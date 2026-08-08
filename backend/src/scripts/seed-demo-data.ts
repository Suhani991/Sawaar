/**
 * One-shot demo-data seed for local/hackathon presentation. Wipes every
 * app-data collection in the connected database and repopulates it with a
 * curated, internally-consistent dataset — the same ~20 designers recur
 * everywhere (portfolio, feed, jobs, collaborations, messages, notifications,
 * search, analytics), matching how a real, lived-in platform would look.
 *
 * PortfolioMetrics/RecruiterMetrics/CommunityMetrics/AnalyticsSnapshot are
 * deliberately NOT seeded here — `MetricsAggregatorService` computes them
 * lazily, straight from the real documents this script creates, the first
 * time any page asks for them. Seeding them by hand would risk drifting out
 * of sync with the underlying data; letting the app compute them guarantees
 * they always agree with it.
 *
 * Run with: npm run seed --workspace=backend
 */
import type { Types } from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '@database/connection';
import { logger } from '@utils/logger';
import { UserRole } from '@sawaar/shared';
import { UserModel } from '@models/user.model';
import { ProfileModel } from '@models/profile.model';
import { PortfolioProjectModel } from '@models/portfolio-project.model';
import { PortfolioMediaModel } from '@models/portfolio-media.model';
import { AIImageAnalysisModel } from '@models/ai-image-analysis.model';
import { PostModel, type PostType } from '@models/post.model';
import { CommentModel } from '@models/comment.model';
import { LikeModel } from '@models/like.model';
import { FollowModel } from '@models/follow.model';
import { BookmarkModel } from '@models/bookmark.model';
import { JobModel } from '@models/job.model';
import { JobApplicationModel } from '@models/job-application.model';
import { JobRecommendationModel } from '@models/job-recommendation.model';
import { CollaborationModel } from '@models/collaboration.model';
import { CollaborationMemberModel } from '@models/collaboration-member.model';
import { CollaborationInvitationModel } from '@models/collaboration-invitation.model';
import { ConversationModel, buildDirectKey } from '@models/conversation.model';
import { ConversationMemberModel } from '@models/conversation-member.model';
import { MessageModel } from '@models/message.model';
import { MessageReadStatusModel } from '@models/message-read-status.model';
import { NotificationModel, type NotificationCategory, type NotificationType } from '@models/notification.model';
import { NotificationGroupModel } from '@models/notification-group.model';
import { MentorRecommendationModel } from '@models/mentor-recommendation.model';
import { TrendScoreModel } from '@models/trend-score.model';
import { TrendHistoryModel } from '@models/trend-history.model';
import { SearchAnalyticsModel } from '@models/search-analytics.model';
import { SearchHistoryModel } from '@models/search-history.model';
import { HashtagModel } from '@models/hashtag.model';
import {
  GARMENT_TYPE_VOCAB,
  STYLE_VOCAB,
  FABRIC_VOCAB,
  COLOR_VOCAB,
  SEASON_VOCAB,
  OCCASION_VOCAB,
  PATTERN_VOCAB,
  FASHION_CATEGORY_VOCAB,
} from '@services/search/vocab';

const DEMO_PASSWORD = 'Password123!';
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * DAY_MS);
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

function pickN<T>(arr: readonly T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0] as T);
  }
  return out;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Verified live (200) Unsplash CDN photo IDs — a mix of portrait/studio shots
// (avatars) and garment/runway/textile shots (portfolio + post media). Reused
// across slots with different crop params rather than one-photo-per-document,
// which is the standard, honest approach for curated demo imagery.
const PORTRAIT_IDS = [
  '1494790108377-be9c29b29330',
  '1500648767791-00dcc994a43e',
  '1438761681033-6461ffad8d80',
  '1544005313-94ddf0286df2',
  '1607746882042-944635dfe10e',
  '1519085360753-af0119f7cbe7',
  '1517841905240-472988babdf9',
  '1524504388940-b1c1722653e1',
  '1531123897727-8f129e1688ce',
  '1487412720507-e7ab37603c6f',
  '1492562080023-ab3db95bfbce',
  '1580489944761-15a19d654956',
  '1509967419530-da38b4704bc6',
  '1571513722275-4b41940f54b8',
  '1550928431-ee0ec6db30d3',
  '1441986300917-64674bd600d8',
  '1465101162946-4377e57745c3',
  '1550614000-4895a10e1bfd',
  '1519741497674-611481863552',
  '1573496359142-b8d87734a5a2',
  '1550246140-29f40b909e5a',
  '1585487000160-6ebcfceb0d03',
  '1560243563-062bfc001d68',
  '1620799140408-edc6dcb6d633',
  '1469334031218-e382a71b716b',
];

const FASHION_IDS = [
  '1445205170230-053b83016050',
  '1490481651871-ab68de25d43d',
  '1483985988355-763728e1935b',
  '1441984904996-e0b6ba687e04',
  '1490578474895-699cd4e2cf59',
  '1524250502761-1ac6f2e30d43',
  '1506634572416-48cdfe530110',
  '1544022613-e87ca75a784a',
  '1595777457583-95e059d581b8',
  '1566206091558-7f218b696731',
  '1521572163474-6864f9cf17ab',
  '1544441893-675973e31985',
  '1552058544-f2b08422138a',
  '1558769132-cb1aea458c5e',
  '1487222477894-8943e31ef7b2',
  '1529626455594-4ff0802cfb7e',
  '1608234808654-2a8875faa7fd',
  '1590649880765-91b1956b8276',
  '1618375569909-3c8616cf7733',
];

function unsplash(id: string, w = 900, h?: number): string {
  const size = h ? `w=${w}&h=${h}&fit=crop` : `w=${w}`;
  return `https://images.unsplash.com/photo-${id}?${size}&q=80&auto=format`;
}

// ---------------------------------------------------------------------------
// Curated designer roster — the same 20 identities recur through every
// collection below, so the platform reads as one lived-in community rather
// than disconnected random rows.
// ---------------------------------------------------------------------------

interface DesignerSeed {
  name: string;
  username: string;
  city: string;
  country: string;
  headline: string;
  bio: string;
  skills: string[];
  softwareSkills: string[];
  primaryCategory: string;
  availability: 'available' | 'busy' | 'not_available';
}

const DESIGNERS: DesignerSeed[] = [
  { name: 'Aanya Kapoor', username: 'aanya_kapoor', city: 'Delhi', country: 'India', headline: 'Bridal & couture designer — hand embroidery, modern silhouettes', bio: 'I design bridal and occasion wear that treats hand embroidery as the headline, not the finish. Ten years into building a couture practice out of Delhi, working mostly in silk and zardozi.', skills: ['bridal wear', 'couture', 'embroidery', 'draping', 'pattern making'], softwareSkills: ['Adobe Illustrator', 'CLO 3D'], primaryCategory: 'bridal wear', availability: 'available' },
  { name: 'Rohan Mehta', username: 'rohan_mehta', city: 'Mumbai', country: 'India', headline: 'Streetwear designer — Mumbai-rooted, globally shown', bio: 'Streetwear built from Mumbai\'s local textile markets and its noise. I like graphic knits, boxy tailoring, and clothes that survive a train commute.', skills: ['streetwear', 'graphic design', 'knitwear', 'silhouette development'], softwareSkills: ['Adobe Photoshop', 'Procreate'], primaryCategory: 'streetwear', availability: 'busy' },
  { name: 'Ishita Rao', username: 'ishita_rao', city: 'Bangalore', country: 'India', headline: 'Sustainable fashion designer — natural dyes, zero-waste patterns', bio: 'I design with zero-waste pattern cutting and plant-based dyes. Every collection starts with the fabric\'s end-of-life, not its silhouette.', skills: ['sustainable fashion', 'zero-waste design', 'natural dyeing', 'textile development'], softwareSkills: ['Adobe Illustrator'], primaryCategory: 'casualwear', availability: 'available' },
  { name: 'Kabir Malhotra', username: 'kabir_malhotra', city: 'Jaipur', country: 'India', headline: 'Menswear designer — sherwani and modern groomswear', bio: 'Modern sherwani and groomswear out of Jaipur, built on Rajasthani embroidery traditions but cut for a 2026 wedding, not a museum.', skills: ['menswear', 'sherwani', 'embroidery', 'tailoring'], softwareSkills: ['Adobe Illustrator', 'CLO 3D'], primaryCategory: 'formal wear', availability: 'available' },
  { name: 'Meera Iyer', username: 'meera_iyer', city: 'Chennai', country: 'India', headline: 'Handloom revivalist — Kanjeevaram-rooted textile design', bio: 'I work directly with Kanjeevaram weavers outside Chennai, translating handloom silk into ready-to-wear that still credits the loom.', skills: ['handloom textiles', 'saree draping', 'weaving liaison', 'color theory'], softwareSkills: ['Adobe Photoshop'], primaryCategory: 'bridal wear', availability: 'busy' },
  { name: 'Vivaan Chatterjee', username: 'vivaan_chatterjee', city: 'Kolkata', country: 'India', headline: 'Avant-garde designer — sculptural, unapologetically strange', bio: 'Avant-garde silhouettes that start as sculpture before they start as clothing. Kolkata studio, Paris ambitions.', skills: ['avant-garde', 'draping', 'conceptual design', 'pattern making'], softwareSkills: ['CLO 3D', 'Rhino'], primaryCategory: 'eveningwear', availability: 'not_available' },
  { name: 'Ananya Desai', username: 'ananya_desai', city: 'Ahmedabad', country: 'India', headline: 'Bridal wear designer — Gujarati mirror-work specialist', bio: 'Bridal lehengas built around Gujarati mirror-work and Bandhani, made for brides who want tradition without the weight.', skills: ['bridal wear', 'mirror work', 'bandhani', 'embellishment'], softwareSkills: ['Adobe Illustrator'], primaryCategory: 'bridal wear', availability: 'available' },
  { name: 'Arjun Nair', username: 'arjun_nair', city: 'Hyderabad', country: 'India', headline: 'Minimalist formalwear designer — quiet tailoring', bio: 'Minimalist formalwear — tailoring stripped down until only the fit is left to notice. Every piece is designed to be worn for a decade.', skills: ['minimalist design', 'tailoring', 'formal wear', 'pattern grading'], softwareSkills: ['CLO 3D', 'Adobe Illustrator'], primaryCategory: 'formal wear', availability: 'available' },
  { name: 'Priya Sharma', username: 'priya_sharma', city: 'Pune', country: 'India', headline: 'Contemporary womenswear designer — everyday elevated', bio: 'Contemporary womenswear for people who want the everyday elevated, not costumed. Clean lines, considered color, no filler pieces.', skills: ['womenswear', 'trend forecasting', 'draping', 'color theory'], softwareSkills: ['Adobe Illustrator', 'Procreate'], primaryCategory: 'womenswear', availability: 'available' },
  { name: 'Zoya Khan', username: 'zoya_khan', city: 'Surat', country: 'India', headline: 'Textile & embroidery designer — Surat\'s zari houses', bio: 'I design embroidery motifs for Surat\'s zari ateliers before they ever reach a garment — pattern-first, fabric-second.', skills: ['embroidery design', 'textile print', 'zari work', 'motif development'], softwareSkills: ['Adobe Illustrator', 'Photoshop'], primaryCategory: 'bridal wear', availability: 'busy' },
  { name: 'Diya Patel', username: 'diya_patel', city: 'Mumbai', country: 'India', headline: 'Resortwear designer — coastal, breathable, unfussy', bio: 'Resortwear built for actual heat — linen, breathable weaves, silhouettes that survive a beach wedding and the flight home.', skills: ['resortwear', 'linen tailoring', 'print design', 'draping'], softwareSkills: ['Adobe Illustrator'], primaryCategory: 'casualwear', availability: 'available' },
  { name: 'Kunal Bose', username: 'kunal_bose', city: 'Kolkata', country: 'India', headline: 'Vintage revivalist — 70s tailoring, modern fabrics', bio: 'I revive 70s Kolkata tailoring silhouettes in modern, more sustainable fabrics — flared trousers and structured collars, done properly.', skills: ['vintage revival', 'tailoring', 'menswear', 'pattern making'], softwareSkills: ['Adobe Photoshop'], primaryCategory: 'menswear', availability: 'busy' },
  { name: 'Tara Reddy', username: 'tara_reddy', city: 'Bangalore', country: 'India', headline: 'Eco-conscious designer — upcycled denim specialist', bio: 'Upcycled denim and deadstock fabric, reworked into pieces that don\'t apologize for being sustainable. Zero virgin fabric since 2023.', skills: ['upcycling', 'denim construction', 'sustainable fashion', 'pattern cutting'], softwareSkills: ['Adobe Illustrator'], primaryCategory: 'streetwear', availability: 'available' },
  { name: 'Aditya Singh', username: 'aditya_singh', city: 'Jaipur', country: 'India', headline: 'Groomswear designer — sherwani, bandhgala, modern cuts', bio: 'Groomswear specialist — bandhgala and sherwani reworked with a slimmer, more current silhouette without losing the ceremony of it.', skills: ['menswear', 'bandhgala', 'tailoring', 'embroidery'], softwareSkills: ['CLO 3D'], primaryCategory: 'formal wear', availability: 'available' },
  { name: 'Sana Fernandes', username: 'sana_fernandes', city: 'Mumbai', country: 'India', headline: 'Editorial designer — dramatic silhouettes for the lens', bio: 'I design for the photograph as much as the body — dramatic silhouettes, strong color-blocking, made for editorial and red carpet.', skills: ['eveningwear', 'color-blocking', 'draping', 'editorial styling'], softwareSkills: ['Adobe Illustrator', 'CLO 3D'], primaryCategory: 'eveningwear', availability: 'busy' },
  { name: 'Elena Rossi', username: 'elena_rossi', city: 'Milan', country: 'Italy', headline: 'Luxury eveningwear designer — Milan ateliers', bio: 'Trained in a Milan atelier before starting my own eveningwear line — Italian tailoring discipline applied to red-carpet gowns.', skills: ['eveningwear', 'italian tailoring', 'draping', 'beadwork'], softwareSkills: ['CLO 3D', 'Adobe Illustrator'], primaryCategory: 'eveningwear', availability: 'not_available' },
  { name: 'Sofia Martins', username: 'sofia_martins', city: 'Paris', country: 'France', headline: 'Haute couture designer — Parisian ateliers, hand finishing', bio: 'Haute couture, hand-finished, made the slow way — every seam considered before it\'s cut. Paris-based, showing twice a year.', skills: ['haute couture', 'hand finishing', 'draping', 'embroidery'], softwareSkills: ['Adobe Illustrator'], primaryCategory: 'eveningwear', availability: 'busy' },
  { name: 'James Whitfield', username: 'james_whitfield', city: 'London', country: 'United Kingdom', headline: 'Savile Row-trained tailor — modern British menswear', bio: 'Savile Row-trained, now running my own menswear line — proper British tailoring, cut for people who actually move in their suits.', skills: ['menswear', 'tailoring', 'suiting', 'pattern grading'], softwareSkills: ['CLO 3D'], primaryCategory: 'formal wear', availability: 'available' },
  { name: 'Yuki Tanaka', username: 'yuki_tanaka', city: 'Tokyo', country: 'Japan', headline: 'Techwear & streetwear designer — Tokyo utility silhouettes', bio: 'Techwear and utility-driven streetwear out of Tokyo — waterproof shells, modular layering, function treated as the aesthetic.', skills: ['techwear', 'streetwear', 'technical textiles', 'pattern making'], softwareSkills: ['CLO 3D', 'Rhino'], primaryCategory: 'streetwear', availability: 'available' },
  { name: 'Isabella Cruz', username: 'isabella_cruz', city: 'New York', country: 'United States', headline: 'Editorial & avant-garde designer — NYC studio', bio: 'Editorial-first design out of a small NYC studio — bold shapes built for a shoot first, a rack second.', skills: ['avant-garde', 'editorial design', 'draping', 'conceptual design'], softwareSkills: ['Adobe Illustrator', 'Procreate'], primaryCategory: 'eveningwear', availability: 'busy' },
];

interface RecruiterSeed {
  name: string;
  username: string;
  companyName: string;
  industry: string;
  city: string;
  country: string;
  description: string;
}

const RECRUITERS: RecruiterSeed[] = [
  { name: 'Naina Chopra', username: 'naina_chopra', companyName: 'Ivory & Ash', industry: 'Luxury bridal house', city: 'Mumbai', country: 'India', description: 'A Mumbai bridal house building a permanent design bench around hand embroidery and modern tailoring.' },
  { name: 'Marcus Webb', username: 'marcus_webb', companyName: 'Northline Studio', industry: 'Menswear tailoring', city: 'London', country: 'United Kingdom', description: 'A London tailoring studio hiring pattern makers and cutters for a growing made-to-measure menswear line.' },
  { name: 'Simran Kaur', username: 'simran_kaur', companyName: 'Loom & Lore', industry: 'Sustainable textiles', city: 'Bangalore', country: 'India', description: 'A sustainable textile and ready-to-wear label sourcing directly from Indian handloom clusters.' },
  { name: 'Giulia Ferrari', username: 'giulia_ferrari', companyName: 'Casa Lumen', industry: 'Luxury eveningwear', city: 'Milan', country: 'Italy', description: 'A Milan eveningwear house producing red-carpet and editorial gowns for a small, growing client list.' },
  { name: 'Devika Rao', username: 'devika_rao', companyName: 'Studio Saffron', industry: 'Contemporary Indian wear', city: 'Delhi', country: 'India', description: 'A Delhi label reworking Indian occasionwear for a younger, globally-minded customer.' },
];

// ---------------------------------------------------------------------------
// Content banks
// ---------------------------------------------------------------------------

const PORTFOLIO_TITLES = [
  'Monsoon Silhouettes', 'Ivory Thread Bridal Capsule', 'Urban Origami', 'Second Skin', 'Zardozi Reimagined',
  'Concrete Bloom', 'Nomad Weave', 'Quiet Structure', 'Marigold Hour', 'The Unfinished Seam',
  'Salt Air Resort Capsule', 'Bandhgala Redux', 'Kanjeevaram Reworked', 'Slow Thread', 'Paper Lantern Eveningwear',
  'Mirror & Mica', 'Field Notes Menswear', 'Zero-Waste Study No.4', 'Desert Bloom Bridal', 'After Hours',
  'Loomline', 'Terracotta Study', 'Ink & Indigo', 'Formal Hours', 'The Long Table Collection',
  'Rewoven', 'Coastal Drift', 'Signal Flare', 'Interior Weather', 'Grand Trunk Road Capsule',
  'Ash & Ember', 'Low Tide Resortwear', 'Structured Bloom', 'Cartography of Cloth', 'Petrichor',
  'Bombay Nights', 'Handloom Diaries', 'Undone Tailoring', 'Sequin Study', 'The Groomswear Edit',
  'Slow Fashion Vol. II', 'Chrome & Chiffon', 'Court & Spark', '野 (Field) Techwear Capsule', 'Threadbare',
  'Bridal Reverie', 'Concrete Garden', 'The Long Season', 'Amber Hour', 'Reclaimed Denim Study',
  'Ceremonial Modern', 'Loose Ends', 'Waxed & Woven', 'Editorial No.7', 'Antique Gold Bridal',
  'Origami Coat', 'Provisional Structures', 'Last Light', 'Woven Correspondence', 'Fever Dream Eveningwear',
];

const PORTFOLIO_DESC_TEMPLATES = [
  (g: string, f: string, o: string) => `A ${o}-facing capsule of ${g} pieces, built around ${f} and finished by hand.`,
  (g: string, f: string, o: string) => `${g[0]?.toUpperCase()}${g.slice(1)} developed for ${o} wear, worked entirely in ${f}.`,
  (g: string, f: string, o: string) => `An exploration of ${f} as structure rather than decoration, shaped into ${g} for ${o} occasions.`,
  (g: string, f: string, o: string) => `A small run of ${g}, cut in ${f} and designed to move well past a single ${o} wearing.`,
];

const POST_CAPTIONS: Array<{ type: PostType; text: string; hashtags: string[] }> = [
  { type: 'fashion_showcase', text: 'The finished capsule, shot on location this morning. Every piece hand-finished over the last six weeks.', hashtags: ['newcollection', 'fashiondesign', 'handmade'] },
  { type: 'behind_the_scenes', text: 'Draping day. Three iterations before this silhouette held its shape without a single dart.', hashtags: ['draping', 'behindthescenes', 'atelier'] },
  { type: 'mood_board', text: 'Where the next capsule is starting — texture and color before a single pattern is cut.', hashtags: ['moodboard', 'designprocess'] },
  { type: 'sketches', text: 'First sketches for the season. Still deciding between the structured sleeve and the raw hem.', hashtags: ['sketch', 'fashionsketch', 'designprocess'] },
  { type: 'collection_launch', text: 'Launching today — the full lookbook is up on my portfolio. Six months of work, finally out in the world.', hashtags: ['launch', 'lookbook', 'newcollection'] },
  { type: 'competition_entry', text: 'Submitted this piece for the design competition this week. Wish me luck.', hashtags: ['competition', 'fashiondesign'] },
  { type: 'design_process', text: 'Pattern-cutting the bodice for the third time — the first two versions pulled at the seam.', hashtags: ['patterncutting', 'designprocess', 'craft'] },
  { type: 'achievement', text: 'This piece was picked up for a shoot this week — first time seeing my work on someone else\'s vision.', hashtags: ['milestone', 'grateful'] },
  { type: 'collaboration_request', text: 'Looking for a photographer for an upcoming capsule shoot — DM if you\'re interested in collaborating.', hashtags: ['collab', 'lookingfor'] },
  { type: 'fashion_showcase', text: 'Detail shot of the embroidery — every motif done by hand, no machine work on this one.', hashtags: ['embroidery', 'handmade', 'craft'] },
  { type: 'behind_the_scenes', text: 'Studio is a mess today but the collection is finally coming together.', hashtags: ['studio', 'behindthescenes'] },
  { type: 'mood_board', text: 'Color story for the next drop — leaning warmer than my usual palette this time.', hashtags: ['colorstory', 'moodboard'] },
];

const JOB_TITLES_BY_CATEGORY: Record<string, string[]> = {
  'bridal wear': ['Senior Bridal Designer', 'Bridal Embroidery Lead', 'Bridalwear Pattern Maker'],
  'formal wear': ['Senior Tailor', 'Menswear Pattern Cutter', 'Formalwear Design Lead'],
  streetwear: ['Streetwear Designer', 'Graphic Print Designer', 'Knitwear Designer'],
  eveningwear: ['Eveningwear Designer', 'Draping Specialist', 'Beadwork Artisan'],
  casualwear: ['Resortwear Designer', 'Sustainable Fashion Designer', 'Textile Developer'],
  womenswear: ['Womenswear Designer', 'Trend Researcher', 'Print & Pattern Designer'],
  menswear: ['Menswear Designer', 'Suiting Specialist', 'Tailoring Apprentice Lead'],
};

const COLLAB_TITLES = [
  'Bridal Capsule — Embroidery x Draping', 'Streetwear Zine Collection', 'Sustainable Denim Rework', 'Sherwani Reimagined', 'Editorial Shoot Collection',
  'Handloom Revival Capsule', 'Menswear Tailoring Study', 'Resortwear Line — Coastal Capsule', 'Avant-Garde Sculpture Series', 'Textile Print Collaboration',
  'Groomswear Modern Edit', 'Upcycled Runway Capsule', 'Techwear Utility Drop', 'Vintage Revival Project', 'Mirror-Work Bridal Line',
  'Cross-City Design Exchange', 'Student Showcase Capsule', 'Competition Entry — Team Build',
];

const COLLAB_DESC_TEMPLATES = [
  (cat: string) => `Building a ${cat} capsule from the ground up — mood board, fittings, and a final lookbook shoot, split across the team.`,
  (cat: string) => `Looking for collaborators to take this ${cat} concept from sketch to finished pieces over the next few months.`,
  (cat: string) => `A small team project reworking ${cat} silhouettes together — open to designers, pattern makers, and a photographer for the final shoot.`,
  (cat: string) => `Pooling skills for a ${cat} capsule — draping, embroidery, and styling all welcome. Deliverable is a finished 4-6 piece lookbook.`,
  (cat: string) => `Started as a solo ${cat} sketch, now looking for the right collaborators to build it into a full small-batch collection.`,
];

// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  await connectDatabase();
  logger.info('Connected. Clearing existing app data…');

  await Promise.all([
    UserModel.deleteMany({}), ProfileModel.deleteMany({}),
    PortfolioProjectModel.deleteMany({}), PortfolioMediaModel.deleteMany({}), AIImageAnalysisModel.deleteMany({}),
    PostModel.deleteMany({}), CommentModel.deleteMany({}), LikeModel.deleteMany({}), FollowModel.deleteMany({}), BookmarkModel.deleteMany({}),
    JobModel.deleteMany({}), JobApplicationModel.deleteMany({}), JobRecommendationModel.deleteMany({}),
    CollaborationModel.deleteMany({}), CollaborationMemberModel.deleteMany({}), CollaborationInvitationModel.deleteMany({}),
    ConversationModel.deleteMany({}), ConversationMemberModel.deleteMany({}), MessageModel.deleteMany({}), MessageReadStatusModel.deleteMany({}),
    NotificationModel.deleteMany({}), NotificationGroupModel.deleteMany({}),
    MentorRecommendationModel.deleteMany({}), TrendScoreModel.deleteMany({}), TrendHistoryModel.deleteMany({}),
    SearchAnalyticsModel.deleteMany({}), SearchHistoryModel.deleteMany({}), HashtagModel.deleteMany({}),
  ]);

  // This dev database has lived across many prior sprints — an index built
  // under an older schema revision can silently diverge from what the model
  // declares today (Mongoose never alters an existing same-name index, only
  // adds missing ones). `syncIndexes()` drops anything stale and rebuilds
  // exactly what each schema currently specifies, so a leftover non-sparse
  // `directKey` unique index (which would reject every conversation past the
  // first, since Mongo's sparse indexes only skip a field that's *absent*,
  // not one explicitly `null`) can't cause a surprise E11000 here.
  await Promise.all([
    UserModel.syncIndexes(), ProfileModel.syncIndexes(),
    PortfolioProjectModel.syncIndexes(), PortfolioMediaModel.syncIndexes(), AIImageAnalysisModel.syncIndexes(),
    PostModel.syncIndexes(), CommentModel.syncIndexes(), LikeModel.syncIndexes(), FollowModel.syncIndexes(), BookmarkModel.syncIndexes(),
    JobModel.syncIndexes(), JobApplicationModel.syncIndexes(), JobRecommendationModel.syncIndexes(),
    CollaborationModel.syncIndexes(), CollaborationMemberModel.syncIndexes(), CollaborationInvitationModel.syncIndexes(),
    ConversationModel.syncIndexes(), ConversationMemberModel.syncIndexes(), MessageModel.syncIndexes(), MessageReadStatusModel.syncIndexes(),
    NotificationModel.syncIndexes(), NotificationGroupModel.syncIndexes(),
    MentorRecommendationModel.syncIndexes(), TrendScoreModel.syncIndexes(), TrendHistoryModel.syncIndexes(),
    SearchAnalyticsModel.syncIndexes(), SearchHistoryModel.syncIndexes(), HashtagModel.syncIndexes(),
  ]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // --- Users + Profiles: designers -------------------------------------------------
  logger.info('Creating designers…');
  const designerUsers = await UserModel.create(
    DESIGNERS.map((d, i) => ({
      name: d.name,
      username: d.username,
      email: `${d.username}@sawaar.demo`,
      passwordHash,
      role: UserRole.DESIGNER,
      isVerified: true,
      lastLoginAt: daysAgo(randInt(0, 5)),
      createdAt: daysAgo(180 - i * 3),
    })),
  );

  const designerProfiles = await ProfileModel.create(
    DESIGNERS.map((d, i) => ({
      userId: designerUsers[i]!._id,
      profileType: 'designer',
      displayName: d.name,
      headline: d.headline,
      bio: d.bio,
      photoUrl: unsplash(PORTRAIT_IDS[i % PORTRAIT_IDS.length]!, 400, 400),
      skills: d.skills,
      softwareSkills: d.softwareSkills,
      location: { city: d.city, country: d.country },
      availability: d.availability,
      careerGoals: `Grow ${d.primaryCategory} work into a full, independent studio practice within the next few years.`,
      jobInterests: [d.primaryCategory],
      experience: [
        { title: d.headline.split(' — ')[0] ?? 'Fashion Designer', company: 'Independent studio', from: daysAgo(900), description: d.bio.slice(0, 140) },
      ],
      education: [
        { institute: 'National Institute of Fashion Technology', degree: 'B.Des Fashion Design', from: daysAgo(2200), to: daysAgo(1500) },
      ],
    })),
  );

  // --- Users + Profiles: recruiters ------------------------------------------------
  logger.info('Creating recruiters…');
  const recruiterUsers = await UserModel.create(
    RECRUITERS.map((r, i) => ({
      name: r.name,
      username: r.username,
      email: `${r.username}@sawaar.demo`,
      passwordHash,
      role: UserRole.RECRUITER,
      isVerified: true,
      lastLoginAt: daysAgo(randInt(0, 5)),
      createdAt: daysAgo(160 - i * 4),
    })),
  );

  await ProfileModel.create(
    RECRUITERS.map((r, i) => ({
      userId: recruiterUsers[i]!._id,
      profileType: 'recruiter',
      displayName: r.name,
      headline: `Hiring lead, ${r.companyName}`,
      photoUrl: unsplash(PORTRAIT_IDS[(i + 12) % PORTRAIT_IDS.length]!, 400, 400),
      location: { city: r.city, country: r.country },
      company: { name: r.companyName, industry: r.industry, description: r.description },
    })),
  );

  const designerIds = designerUsers.map((u) => u._id);
  const recruiterIds = recruiterUsers.map((u) => u._id);

  // --- Portfolio projects + media ---------------------------------------------------
  logger.info('Creating portfolio projects…');
  type ProjectPlan = { ownerIdx: number; title: string; category: string };
  const projectPlans: ProjectPlan[] = [];
  let titleIdx = 0;
  for (let i = 0; i < DESIGNERS.length; i++) {
    const count = randInt(2, 4);
    for (let c = 0; c < count; c++) {
      projectPlans.push({ ownerIdx: i, title: PORTFOLIO_TITLES[titleIdx % PORTFOLIO_TITLES.length]!, category: DESIGNERS[i]!.primaryCategory });
      titleIdx++;
    }
  }

  const projects = await PortfolioProjectModel.create(
    projectPlans.map((p) => {
      const garment = pick(GARMENT_TYPE_VOCAB);
      const fabric = pick(FABRIC_VOCAB);
      const occasion = pick(OCCASION_VOCAB);
      const style = pick(STYLE_VOCAB);
      const desc = pick(PORTFOLIO_DESC_TEMPLATES)(garment, fabric, occasion);
      return {
        ownerId: designerIds[p.ownerIdx],
        title: p.title,
        description: desc,
        category: p.category,
        subcategory: style,
        tags: [garment, fabric, style, occasion],
        designProcess: `Started from a ${style} reference board, then developed the ${garment} silhouette across three fittings before finalizing in ${fabric}.`,
        materialsUsed: [fabric, pick(FABRIC_VOCAB)],
        projectDate: daysAgo(randInt(10, 300)),
        visibility: 'public',
        aggregateAiTags: {
          garmentTypes: [garment],
          styles: [style],
          colorPalette: pickN(COLOR_VOCAB, 3),
          fabrics: [fabric],
          keywords: [garment, style, fabric],
          seasons: [pick(SEASON_VOCAB)],
          occasions: [occasion],
          patterns: [pick(PATTERN_VOCAB)],
          fashionCategories: [pick(FASHION_CATEGORY_VOCAB)],
        },
        latestTrendScore: { score: randInt(55, 96), confidence: randInt(70, 98), computedAt: daysAgo(randInt(1, 60)) },
        moderationStatus: 'visible',
        createdAt: daysAgo(randInt(5, 280)),
      };
    }),
  );

  logger.info('Creating portfolio media + AI analysis…');
  for (const project of projects) {
    const mediaCount = randInt(1, 4);
    const mediaDocs = await PortfolioMediaModel.create(
      Array.from({ length: mediaCount }, (_, i) => ({
        projectId: project._id,
        ownerId: project.ownerId,
        type: 'image' as const,
        url: unsplash(pick(FASHION_IDS), 1200, 1500),
        publicId: `demo/${project._id.toString()}-${i}`,
        thumbnailUrl: unsplash(pick(FASHION_IDS), 500, 625),
        order: i,
        aiStatus: 'analyzed' as const,
      })),
    );

    const analysisDocs = await AIImageAnalysisModel.create(
      mediaDocs.map((m) => ({
        mediaId: m._id,
        projectId: project._id,
        ownerId: project.ownerId,
        status: 'completed',
        garmentType: pick(GARMENT_TYPE_VOCAB),
        style: pick(STYLE_VOCAB),
        fabric: pick(FABRIC_VOCAB),
        pattern: pick(PATTERN_VOCAB),
        occasion: pick(OCCASION_VOCAB),
        season: pick(SEASON_VOCAB),
        fashionCategory: pick(FASHION_CATEGORY_VOCAB),
        colorPalette: pickN(COLOR_VOCAB, 3),
        primaryColor: pick(COLOR_VOCAB),
        keywords: pickN([...STYLE_VOCAB, ...GARMENT_TYPE_VOCAB], 4),
        confidenceScore: randInt(72, 98),
        summary: 'AI-tagged automatically from the uploaded image — garment, fabric, and styling attributes extracted for search and trend scoring.',
        analyzedAt: daysAgo(randInt(1, 200)),
      })),
    );
    // `analysisDocs` is created in the same order as `mediaDocs` — link each
    // media item back to its own analysis row rather than leaving it null.
    for (let i = 0; i < mediaDocs.length; i++) {
      mediaDocs[i]!.aiAnalysisId = analysisDocs[i]!._id;
      await mediaDocs[i]!.save();
    }

    const first = mediaDocs[0]!;
    project.thumbnailMediaId = first._id;
    project.thumbnailUrl = first.thumbnailUrl ?? first.url;
    project.mediaCount = mediaDocs.length;
    project.viewsCount = randInt(40, 900);
    await project.save();
  }

  // --- Posts --------------------------------------------------------------------
  logger.info('Creating feed posts…');
  const POST_COUNT = 72;
  const postPlans = Array.from({ length: POST_COUNT }, (_, i) => {
    const ownerIdx = i % DESIGNERS.length;
    const template = pick(POST_CAPTIONS);
    const ownerProjects = projects.filter((p) => p.ownerId.equals(designerIds[ownerIdx]!));
    const linkedProject = Math.random() < 0.6 && ownerProjects.length > 0 ? pick(ownerProjects) : null;
    return { ownerIdx, template, linkedProject };
  });

  const posts = await PostModel.create(
    postPlans.map((p, i) => ({
      authorId: designerIds[p.ownerIdx],
      postType: p.template.type,
      text: p.template.text,
      media: [
        {
          url: unsplash(pick(FASHION_IDS), 1200, 1200),
          publicId: `demo/post-${i}`,
          type: 'image',
          width: 1200,
          height: 1200,
          order: 0,
        },
      ],
      hashtags: p.template.hashtags,
      linkedPortfolioProjectId: p.linkedProject?._id ?? null,
      visibility: 'public',
      status: 'published',
      isEditorsPick: Math.random() < 0.12,
      trendingScore: randInt(0, 100),
      moderationStatus: 'visible',
      viewsCount: randInt(80, 2400),
      createdAt: daysAgo(randInt(0, 75)),
    })),
  );

  // Hashtags collection, derived from what posts actually used.
  const hashtagCounts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.hashtags) hashtagCounts.set(tag, (hashtagCounts.get(tag) ?? 0) + 1);
  }
  await HashtagModel.create(
    Array.from(hashtagCounts.entries()).map(([tag, count]) => ({ tag, postsCount: count, lastUsedAt: daysAgo(randInt(0, 30)) })),
  );

  // --- Likes + Comments (posts + portfolios) --------------------------------------
  logger.info('Creating likes and comments…');
  const notificationEvents: Array<{
    recipientId: Types.ObjectId;
    actorId: Types.ObjectId | null;
    category: NotificationCategory;
    type: NotificationType;
    title: string;
    body: string;
    link: string | null;
    createdAt: Date;
  }> = [];

  const commentLines = [
    'This is stunning work — the finishing is incredible.',
    'The color palette here is so considered. Love this.',
    'Would love to know more about your process for this piece.',
    'The silhouette is so clean. Great craftsmanship.',
    'This deserves way more attention. Beautiful.',
    'The embroidery detail is next level.',
    'Following your work closely — this is a favorite so far.',
  ];

  async function likeAndComment(
    targetType: 'post' | 'portfolioProject',
    targetId: Types.ObjectId,
    recipientId: Types.ObjectId,
    excludeIdx: number,
  ): Promise<void> {
    const likerIdxs = pickN(
      designerIds.map((_, idx) => idx).filter((idx) => idx !== excludeIdx),
      randInt(2, 10),
    );
    if (likerIdxs.length > 0) {
      await LikeModel.create(likerIdxs.map((idx) => ({ userId: designerIds[idx], targetType, targetId })));
    }
    const commenterIdxs = pickN(likerIdxs, Math.min(likerIdxs.length, randInt(0, 3)));
    for (const idx of commenterIdxs) {
      await CommentModel.create({ authorId: designerIds[idx], targetType, targetId, text: pick(commentLines) });
      notificationEvents.push({
        recipientId,
        actorId: designerIds[idx]!,
        category: targetType === 'post' ? 'feed' : 'portfolio',
        type: 'comment_received',
        title: 'New comment',
        body: `${DESIGNERS[idx]!.name} commented on your ${targetType === 'post' ? 'post' : 'portfolio project'}.`,
        link: null,
        createdAt: daysAgo(randInt(0, 20)),
      });
    }
    if (likerIdxs.length > 0) {
      notificationEvents.push({
        recipientId,
        actorId: designerIds[likerIdxs[0]!]!,
        category: targetType === 'post' ? 'feed' : 'portfolio',
        type: 'like_received',
        title: 'New like',
        body:
          likerIdxs.length === 1
            ? `${DESIGNERS[likerIdxs[0]!]!.name} liked your ${targetType === 'post' ? 'post' : 'portfolio project'}.`
            : `${DESIGNERS[likerIdxs[0]!]!.name} and ${likerIdxs.length - 1} others liked your ${targetType === 'post' ? 'post' : 'portfolio project'}.`,
        link: null,
        createdAt: daysAgo(randInt(0, 20)),
      });
    }
  }

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i]!;
    const ownerIdx = postPlans[i]!.ownerIdx;
    await likeAndComment('post', post._id, designerIds[ownerIdx]!, ownerIdx);
  }
  for (const project of projects) {
    const ownerIdx = designerIds.findIndex((id) => id.equals(project.ownerId));
    await likeAndComment('portfolioProject', project._id, project.ownerId, ownerIdx);
  }

  // Recompute real like/comment counts from what was actually inserted (the
  // per-target update above is a no-op placeholder — counts are derived here
  // in one pass so they can never drift from the underlying rows).
  logger.info('Reconciling engagement counts…');
  for (const post of posts) {
    const [likesCount, commentsCount] = await Promise.all([
      LikeModel.countDocuments({ targetType: 'post', targetId: post._id }),
      CommentModel.countDocuments({ targetType: 'post', targetId: post._id }),
    ]);
    post.likesCount = likesCount;
    post.commentsCount = commentsCount;
    await post.save();
  }
  for (const project of projects) {
    const [likesCount, commentsCount] = await Promise.all([
      LikeModel.countDocuments({ targetType: 'portfolioProject', targetId: project._id }),
      CommentModel.countDocuments({ targetType: 'portfolioProject', targetId: project._id }),
    ]);
    project.likesCount = likesCount;
    project.commentsCount = commentsCount;
    await project.save();
  }

  // --- Follows ---------------------------------------------------------------------
  logger.info('Creating follows…');
  const followPairs = new Set<string>();
  const follows: Array<{ followerId: Types.ObjectId; followingId: Types.ObjectId }> = [];
  for (let i = 0; i < designerIds.length; i++) {
    const followingCount = randInt(3, 9);
    const targets = pickN(
      designerIds.map((_, idx) => idx).filter((idx) => idx !== i),
      followingCount,
    );
    for (const t of targets) {
      const key = `${i}:${t}`;
      if (followPairs.has(key)) continue;
      followPairs.add(key);
      follows.push({ followerId: designerIds[i]!, followingId: designerIds[t]! });
      notificationEvents.push({
        recipientId: designerIds[t]!,
        actorId: designerIds[i]!,
        category: 'peers',
        type: 'new_follower',
        title: 'New follower',
        body: `${DESIGNERS[i]!.name} started following you.`,
        link: `/profile/${DESIGNERS[i]!.username}`,
        createdAt: daysAgo(randInt(0, 40)),
      });
    }
  }
  await FollowModel.create(follows);

  for (let i = 0; i < designerProfiles.length; i++) {
    const followersCount = follows.filter((f) => f.followingId.equals(designerIds[i]!)).length;
    const followingCount = follows.filter((f) => f.followerId.equals(designerIds[i]!)).length;
    designerProfiles[i]!.followersCount = followersCount;
    designerProfiles[i]!.followingCount = followingCount;
    designerProfiles[i]!.portfolioProjectsCount = projects.filter((p) => p.ownerId.equals(designerIds[i]!)).length;
    designerProfiles[i]!.viewsCount = randInt(200, 5000);
    await designerProfiles[i]!.save();
  }

  // --- Bookmarks ---------------------------------------------------------------------
  logger.info('Creating bookmarks…');
  const bookmarkDocs: Array<{ userId: Types.ObjectId; targetType: 'post' | 'portfolioProject'; targetId: Types.ObjectId }> = [];
  for (let i = 0; i < designerIds.length; i++) {
    for (const post of pickN(posts, randInt(1, 4))) {
      bookmarkDocs.push({ userId: designerIds[i]!, targetType: 'post', targetId: post._id });
    }
    for (const project of pickN(projects, randInt(0, 3))) {
      bookmarkDocs.push({ userId: designerIds[i]!, targetType: 'portfolioProject', targetId: project._id });
    }
  }
  // Dedupe (userId,targetType,targetId) to respect the unique index.
  const seenBookmarks = new Set<string>();
  const dedupedBookmarks = bookmarkDocs.filter((b) => {
    const key = `${b.userId.toString()}:${b.targetType}:${b.targetId.toString()}`;
    if (seenBookmarks.has(key)) return false;
    seenBookmarks.add(key);
    return true;
  });
  await BookmarkModel.create(dedupedBookmarks);
  for (const post of posts) {
    post.bookmarksCount = dedupedBookmarks.filter((b) => b.targetType === 'post' && b.targetId.equals(post._id)).length;
    await post.save();
  }
  for (const project of projects) {
    project.bookmarksCount = dedupedBookmarks.filter((b) => b.targetType === 'portfolioProject' && b.targetId.equals(project._id)).length;
    await project.save();
  }

  // --- Jobs --------------------------------------------------------------------------
  logger.info('Creating jobs…');
  const JOB_COUNT = 22;
  const jobCategories = Object.keys(JOB_TITLES_BY_CATEGORY);
  const jobPlans = Array.from({ length: JOB_COUNT }, (_, i) => {
    const recruiterIdx = i % RECRUITERS.length;
    const category = jobCategories[i % jobCategories.length]!;
    const title = pick(JOB_TITLES_BY_CATEGORY[category]!);
    return { recruiterIdx, category, title };
  });

  const jobs = await JobModel.create(
    jobPlans.map((p, i) => ({
      recruiterId: recruiterIds[p.recruiterIdx],
      title: p.title,
      companyName: RECRUITERS[p.recruiterIdx]!.companyName,
      description: `${RECRUITERS[p.recruiterIdx]!.companyName} is hiring a ${p.title.toLowerCase()} to join our ${p.category} line. You'll work directly with our design lead on upcoming collections, from concept through to production-ready patterns.`,
      category: p.category,
      requiredSkills: pickN([...STYLE_VOCAB, ...GARMENT_TYPE_VOCAB], 4),
      preferredSkills: pickN(FABRIC_VOCAB, 2),
      experienceLevel: pick(['entry', 'mid', 'senior'] as const),
      location: { city: RECRUITERS[p.recruiterIdx]!.city, country: RECRUITERS[p.recruiterIdx]!.country, remote: Math.random() < 0.3 },
      type: pick(['full-time', 'part-time', 'freelance', 'internship'] as const),
      salaryRange: { min: randInt(4, 8) * 100000, max: randInt(9, 16) * 100000, currency: 'INR' },
      deadline: daysAgo(-randInt(10, 60)),
      status: i < 19 ? 'open' : (pick(['closed', 'draft']) as 'closed' | 'draft'),
      viewsCount: randInt(50, 1200),
      createdAt: daysAgo(randInt(1, 90)),
    })),
  );

  // --- Job applications + notifications ------------------------------------------
  logger.info('Creating job applications…');
  const applicationStatuses = ['applied', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_extended', 'accepted', 'rejected'] as const;
  const applicationPairs = new Set<string>();
  for (const job of jobs.filter((j) => j.status === 'open')) {
    const applicantIdxs = pickN(
      designerIds.map((_, idx) => idx),
      randInt(1, 5),
    );
    for (const idx of applicantIdxs) {
      const key = `${job._id.toString()}:${idx}`;
      if (applicationPairs.has(key)) continue;
      applicationPairs.add(key);
      const status = pick(applicationStatuses);
      const ownerProjects = projects.filter((p) => p.ownerId.equals(designerIds[idx]!));
      const application = await JobApplicationModel.create({
        jobId: job._id,
        designerId: designerIds[idx],
        coverNote: `I'd love to bring my ${DESIGNERS[idx]!.primaryCategory} background to this role — my recent work leans directly into what you're building.`,
        attachedPortfolioProjectId: ownerProjects.length > 0 ? pick(ownerProjects)._id : null,
        matchScore: {
          score: randInt(55, 97),
          explanation: `Strong overlap on ${job.category} and required skills, based on portfolio tagging and stated experience.`,
          missingSkills: pickN(FABRIC_VOCAB, 1),
          portfolioStrength: randInt(50, 95),
          computedAt: daysAgo(randInt(0, 30)),
        },
        status,
        interviewStatus: status === 'interview_scheduled' ? 'scheduled' : 'not_scheduled',
        interviewAt: status === 'interview_scheduled' ? daysAgo(-randInt(2, 14)) : null,
        createdAt: daysAgo(randInt(1, 45)),
      });
      job.applicationsCount += 1;

      notificationEvents.push({
        recipientId: job.recruiterId,
        actorId: designerIds[idx]!,
        category: 'recruiter',
        type: 'application_submitted',
        title: 'New applicant',
        body: `${DESIGNERS[idx]!.name} applied to ${job.title}.`,
        link: `/jobs/browse/${job._id.toString()}`,
        createdAt: application.createdAt,
      });
      if (status !== 'applied') {
        notificationEvents.push({
          recipientId: designerIds[idx]!,
          actorId: null,
          category: 'jobs',
          type: 'application_status_updated',
          title: 'Application update',
          body: `Your application for ${job.title} at ${job.companyName} is now "${status.replace('_', ' ')}".`,
          link: `/jobs/browse/${job._id.toString()}`,
          createdAt: daysAgo(randInt(0, 20)),
        });
      }
    }
    await job.save();
  }

  // --- Job recommendations (AI / TalentMatch) --------------------------------------
  // The home page's "Recent Jobs" widget reads directly from this collection
  // (DiscoveryService.recommendedJobs → jobRecommendationRepository.listByDesigner)
  // with no live-fallback computation — a designer with zero rows here sees a
  // bare "Complete your portfolio…" empty state regardless of how populated
  // the rest of their account is. Every designer gets at least one, then a
  // handful more go to random designers for variety.
  logger.info('Creating job recommendations…');
  const openJobs = jobs.filter((j) => j.status === 'open');
  const recPairs = new Set<string>();
  let recCount = 0;

  async function createJobRecommendation(designerIdx: number, rank: number): Promise<boolean> {
    const candidateJobs = openJobs.filter((job) => {
      const key = `${job._id.toString()}:${designerIdx}`;
      return !recPairs.has(key) && !applicationPairs.has(key);
    });
    if (candidateJobs.length === 0) return false;
    const job = pick(candidateJobs);
    recPairs.add(`${job._id.toString()}:${designerIdx}`);

    const ownerProjects = projects.filter((p) => p.ownerId.equals(designerIds[designerIdx]!));
    const topProject = ownerProjects.length > 0 ? pick(ownerProjects) : null;
    await JobRecommendationModel.create({
      jobId: job._id,
      designerId: designerIds[designerIdx],
      score: randInt(70, 98),
      deterministicScore: randInt(65, 95),
      confidence: randInt(70, 97),
      portfolioStrength: randInt(60, 96),
      matchedSkills: pickN(job.requiredSkills, Math.min(job.requiredSkills.length, 3)),
      missingSkills: pickN(FABRIC_VOCAB, 1),
      breakdown: {
        requiredSkills: randInt(60, 100),
        preferredSkills: randInt(50, 100),
        portfolioCategory: randInt(60, 100),
        styleSenseTags: randInt(55, 100),
        trendScore: randInt(50, 100),
        experienceLevel: randInt(50, 100),
        softwareSkills: randInt(50, 100),
        portfolioQuality: randInt(60, 100),
        education: randInt(40, 100),
      },
      summary: `Strong ${job.category} alignment — recent portfolio work and stated skills closely match this role's requirements.`,
      reasons: [`Active in ${job.category}`, 'Portfolio trend score above platform average'],
      interviewPriority: pick(['high', 'medium', 'low'] as const),
      rank,
      topProjectId: topProject?._id ?? null,
      topProjectTitle: topProject?.title ?? null,
      topProjectThumbnailUrl: topProject?.thumbnailUrl ?? null,
      computedAt: daysAgo(randInt(0, 10)),
      expiresAt: daysAgo(-30),
    });
    recCount++;

    notificationEvents.push({
      recipientId: designerIds[designerIdx]!,
      actorId: null,
      category: 'talentmatch',
      type: 'new_recommended_job',
      title: 'New job match',
      body: `TalentMatch found a strong fit: ${job.title} at ${job.companyName}.`,
      link: `/jobs/browse/${job._id.toString()}`,
      createdAt: daysAgo(randInt(0, 10)),
    });
    return true;
  }

  for (let i = 0; i < designerIds.length; i++) {
    await createJobRecommendation(i, 1);
  }
  const bonusRecCount = 5;
  for (let i = 0; i < bonusRecCount; i++) {
    await createJobRecommendation(randInt(0, designerIds.length - 1), 2);
  }

  // --- Collaborations ----------------------------------------------------------------
  logger.info('Creating collaborations…');
  const COLLAB_COUNT = 18;
  const collaborations = await CollaborationModel.create(
    Array.from({ length: COLLAB_COUNT }, (_, i) => {
      const ownerIdx = i % designerIds.length;
      return {
        ownerId: designerIds[ownerIdx],
        title: COLLAB_TITLES[i % COLLAB_TITLES.length],
        description: pick(COLLAB_DESC_TEMPLATES)(DESIGNERS[ownerIdx]!.primaryCategory),
        requiredSkills: pickN([...STYLE_VOCAB, ...GARMENT_TYPE_VOCAB], 3),
        category: DESIGNERS[ownerIdx]!.primaryCategory,
        projectType: pick(['personal', 'commercial', 'competition', 'student', 'other'] as const),
        timeline: { startDate: daysAgo(randInt(0, 30)), endDate: daysAgo(-randInt(30, 120)) },
        expectedDeliverables: ['Mood board', 'Final lookbook', '3-5 finished pieces'],
        visibility: 'public',
        maxTeamSize: randInt(3, 8),
        membersCount: 1,
        status: 'active',
        moderationStatus: 'visible',
        createdAt: daysAgo(randInt(1, 100)),
      };
    }),
  );

  logger.info('Creating collaboration members + invitations…');
  const collabRoles = ['designer', 'illustrator', 'pattern_maker', 'textile_specialist', 'photographer', 'stylist'] as const;
  for (const collab of collaborations) {
    const ownerIdx = designerIds.findIndex((id) => id.equals(collab.ownerId));
    await CollaborationMemberModel.create({ collaborationId: collab._id, userId: collab.ownerId, role: 'owner', joinedAt: collab.createdAt });

    const memberIdxs = pickN(
      designerIds.map((_, idx) => idx).filter((idx) => idx !== ownerIdx),
      randInt(1, 4),
    );
    for (const idx of memberIdxs) {
      await CollaborationMemberModel.create({ collaborationId: collab._id, userId: designerIds[idx], role: pick(collabRoles), joinedAt: daysAgo(randInt(0, 20)) });
    }
    collab.membersCount = memberIdxs.length + 1;
    await collab.save();

    const inviteeIdxs = pickN(
      designerIds.map((_, idx) => idx).filter((idx) => idx !== ownerIdx && !memberIdxs.includes(idx)),
      randInt(0, 2),
    );
    for (const idx of inviteeIdxs) {
      await CollaborationInvitationModel.create({
        collaborationId: collab._id,
        inviterId: collab.ownerId,
        inviteeId: designerIds[idx],
        role: pick(collabRoles),
        message: `Would love to have you on board for "${collab.title}" — your work feels like a strong fit for this capsule.`,
        status: 'pending',
      });
      notificationEvents.push({
        recipientId: designerIds[idx]!,
        actorId: collab.ownerId,
        category: 'peers',
        type: 'collaboration_invitation',
        title: 'Collaboration invitation',
        body: `${DESIGNERS[ownerIdx]!.name} invited you to join "${collab.title}".`,
        link: `/collaborations/${collab._id.toString()}`,
        createdAt: daysAgo(randInt(0, 15)),
      });
    }
  }

  // --- Conversations + messages -------------------------------------------------------
  logger.info('Creating conversations + messages…');
  const messageLines = [
    'Hey! Loved the piece you posted this week — how long did the embroidery take?',
    'Thanks so much, means a lot! It was about two weeks of hand work on that one.',
    'Would you be open to collaborating on something this season?',
    'Absolutely, I\'d love that. What did you have in mind?',
    'Sending over a few reference images for the capsule we talked about.',
    'These are great — I think the second one is the direction to go.',
    'Are you free for a call this week to talk through the brief?',
    'Yes, Thursday afternoon works well for me.',
    'Just applied to the role you mentioned — thank you for the tip!',
    'Good luck! Your portfolio is strong, you should hear back soon.',
  ];

  const conversationPairs = new Set<string>();
  const DIRECT_CONVO_COUNT = 27;
  let created = 0;
  while (created < DIRECT_CONVO_COUNT) {
    const a = randInt(0, designerIds.length - 1);
    const b = randInt(0, designerIds.length - 1);
    if (a === b) continue;
    const key = [a, b].sort().join(':');
    if (conversationPairs.has(key)) continue;
    conversationPairs.add(key);
    created++;

    const userA = designerIds[a]!;
    const userB = designerIds[b]!;
    const directKey = buildDirectKey(userA.toString(), userB.toString());
    const conversation = await ConversationModel.create({ type: 'direct', createdBy: userA, directKey, membersCount: 2 });
    await ConversationMemberModel.create([
      { conversationId: conversation._id, userId: userA, joinedAt: conversation.createdAt },
      { conversationId: conversation._id, userId: userB, joinedAt: conversation.createdAt },
    ]);

    const messageCount = randInt(2, 6);
    const conversationAgeDays = randInt(1, 21);
    const conversationStart = daysAgo(conversationAgeDays);
    let lastMessage = null;
    let lastSenderIdx = a;
    for (let m = 0; m < messageCount; m++) {
      const senderIdx = m % 2 === 0 ? a : b;
      lastSenderIdx = senderIdx;
      lastMessage = await MessageModel.create({
        conversationId: conversation._id,
        senderId: designerIds[senderIdx],
        type: 'text',
        text: messageLines[(m + a + b) % messageLines.length],
        createdAt: new Date(conversationStart.getTime() + (m * conversationAgeDays * DAY_MS) / messageCount),
      });
    }
    if (lastMessage) {
      conversation.lastMessageId = lastMessage._id;
      conversation.lastMessagePreview = lastMessage.text;
      conversation.lastMessageSenderId = lastMessage.senderId;
      conversation.lastMessageAt = lastMessage.createdAt;
      await conversation.save();

      const recipientIdx = lastSenderIdx === a ? b : a;
      notificationEvents.push({
        recipientId: designerIds[recipientIdx]!,
        actorId: lastMessage.senderId,
        category: 'messaging',
        type: 'new_message',
        title: 'New message',
        body: `${DESIGNERS[lastSenderIdx]!.name}: ${lastMessage.text?.slice(0, 60)}`,
        link: '/messages',
        createdAt: lastMessage.createdAt,
      });
    }

    // Mark most conversations as fully read; leave a few with unread state for realism.
    const readUpTo = Math.random() < 0.75 ? lastMessage?._id : null;
    await MessageReadStatusModel.create([
      { conversationId: conversation._id, userId: userA, lastReadMessageId: readUpTo, lastReadAt: readUpTo ? new Date() : null },
      { conversationId: conversation._id, userId: userB, lastReadMessageId: readUpTo, lastReadAt: readUpTo ? new Date() : null },
    ]);
  }

  // Exactly one group conversation. `Conversation.directKey` has a unique+
  // sparse index, but Mongo's "sparse" only exempts a document where the
  // field is entirely *absent* — the schema's `default: null` explicitly
  // writes `directKey: null` on every non-direct conversation, so a second
  // group chat would collide on that same null value (a pre-existing schema
  // gotcha, not something introduced here — flagged separately, not fixed,
  // since patching conversation.model.ts is out of scope for a demo-data
  // pass). One group conversation is enough to demo the collaboration-chat
  // surface without tripping it.
  const GROUP_CONVO_COUNT = 1;
  for (let i = 0; i < GROUP_CONVO_COUNT; i++) {
    const collab = collaborations[i * 3]!;
    const members = await CollaborationMemberModel.find({ collaborationId: collab._id });
    if (members.length < 2) continue;
    const conversation = await ConversationModel.create({
      type: 'group',
      title: collab.title,
      ownerId: collab.ownerId,
      createdBy: collab.ownerId,
      collaborationId: collab._id,
      membersCount: members.length,
    });
    await ConversationMemberModel.create(
      members.map((m) => ({ conversationId: conversation._id, userId: m.userId, role: m.role === 'owner' ? 'owner' : 'member' })),
    );
    let lastMessage = null;
    const groupConvoAgeDays = randInt(1, 14);
    const groupConvoStart = daysAgo(groupConvoAgeDays);
    const groupMessageCount = 4;
    for (let m = 0; m < groupMessageCount; m++) {
      const sender = members[m % members.length]!.userId;
      lastMessage = await MessageModel.create({
        conversationId: conversation._id,
        senderId: sender,
        type: 'text',
        text: pick(messageLines),
        createdAt: new Date(groupConvoStart.getTime() + (m * groupConvoAgeDays * DAY_MS) / groupMessageCount),
      });
    }
    if (lastMessage) {
      conversation.lastMessageId = lastMessage._id;
      conversation.lastMessagePreview = lastMessage.text;
      conversation.lastMessageSenderId = lastMessage.senderId;
      conversation.lastMessageAt = lastMessage.createdAt;
      await conversation.save();
    }
    await MessageReadStatusModel.create(
      members.map((m) => ({ conversationId: conversation._id, userId: m.userId, lastReadMessageId: lastMessage?._id ?? null, lastReadAt: new Date() })),
    );
  }

  // --- Mentor recommendations (Style Mentor AI) ---------------------------------------
  logger.info('Creating mentor recommendations…');
  const mentorDesignerIdxs = pickN(
    designerIds.map((_, idx) => idx),
    12,
  );
  for (const idx of mentorDesignerIdxs) {
    const ownerProjects = projects.filter((p) => p.ownerId.equals(designerIds[idx]!));
    const project = ownerProjects.length > 0 ? pick(ownerProjects) : null;
    const task = Math.random() < 0.5 ? ('portfolio_review' as const) : ('career_roadmap' as const);
    const payload =
      task === 'portfolio_review'
        ? {
            summary: `Your ${DESIGNERS[idx]!.primaryCategory} work shows a clear point of view — the finishing on recent pieces is strong, and the portfolio would benefit from tighter sequencing.`,
            strengths: ['Strong hand-finishing and construction quality', 'Consistent, recognizable color palette', 'Good use of texture and fabric contrast'],
            weaknesses: ['Portfolio sequencing could tell a clearer story', 'A few projects are missing detail shots'],
            suggestions: ['Lead with your strongest capsule', 'Add 2-3 detail/process shots per project', 'Group projects by theme rather than date'],
            scores: { professionalism: randInt(70, 95), presentation: randInt(65, 92), creativity: randInt(75, 97), technical: randInt(70, 95) },
          }
        : {
            summary: `Based on your ${DESIGNERS[idx]!.primaryCategory} focus, here's a roadmap to grow from independent designer to studio lead over the next 18 months.`,
            recommendedSkills: pickN([...STYLE_VOCAB, 'pattern grading', 'production management'], 4),
            phases: [
              { title: 'Strengthen your niche', timeframe: '0-6 months', focus: `Deepen your ${DESIGNERS[idx]!.primaryCategory} specialty with 2-3 more capsules`, courses: ['Advanced pattern cutting'], projectIdeas: ['A themed capsule collection'] },
              { title: 'Build visibility', timeframe: '6-12 months', focus: 'Submit to competitions and pitch collaborations', courses: ['Portfolio storytelling'], projectIdeas: ['A collaboration with a photographer'] },
              { title: 'Scale the practice', timeframe: '12-18 months', focus: 'Take on a small team or production partner', courses: ['Small studio production management'], projectIdeas: ['A small-batch ready-to-wear line'] },
            ],
            progression: ['Independent Designer', 'Studio Lead', 'Creative Director'],
          };
    await MentorRecommendationModel.create({
      ownerId: designerIds[idx],
      task,
      contextHash: `seed-${idx}-${task}`,
      projectId: project?._id ?? null,
      payload,
      provider: 'gemini',
      createdAt: daysAgo(randInt(0, 21)),
    });
    notificationEvents.push({
      recipientId: designerIds[idx]!,
      actorId: null,
      category: 'mentor',
      type: task === 'portfolio_review' ? 'portfolio_review_ready' : 'new_career_recommendations',
      title: task === 'portfolio_review' ? 'Portfolio review ready' : 'New career roadmap',
      body: task === 'portfolio_review' ? 'Style Mentor finished reviewing your portfolio.' : 'Style Mentor put together a new career roadmap for you.',
      link: '/mentor',
      createdAt: daysAgo(randInt(0, 21)),
    });
  }

  // --- Trend scores + history (TrendPulse) ---------------------------------------------
  logger.info('Creating trend scores…');
  for (let i = 0; i < designerIds.length; i++) {
    const ownerProjects = projects.filter((p) => p.ownerId.equals(designerIds[i]!));
    const overall = randInt(55, 95);
    await TrendScoreModel.create({
      ownerId: designerIds[i],
      overallScore: overall,
      deterministicScore: Math.max(0, overall - randInt(0, 8)),
      confidence: randInt(75, 98),
      datasetVersion: '2026.2',
      datasetSeason: 'Spring/Summer 2026',
      summary: `Your ${DESIGNERS[i]!.primaryCategory} work aligns well with this season's dataset — strongest overlap in color and fabric choices.`,
      breakdown: {
        style: randInt(50, 100), color: randInt(50, 100), garmentType: randInt(50, 100), fabric: randInt(50, 100),
        pattern: randInt(50, 100), season: randInt(50, 100), occasion: randInt(50, 100), diversity: randInt(50, 100), consistency: randInt(50, 100),
      },
      strengths: [{ label: pick(STYLE_VOCAB), dimension: 'style', trendWeight: Math.random() }],
      weaknesses: [{ label: pick(PATTERN_VOCAB), dimension: 'pattern', trendWeight: Math.random() * 0.5 }],
      recommendations: ['Lean further into your strongest color palette', 'Experiment with one trending pattern this season'],
      dimensionAnalyses: {
        style: { score: randInt(50, 100), summary: `Your ${pick(STYLE_VOCAB)} styling is well aligned with current trend data.`, trendingElements: pickN(STYLE_VOCAB, 2), missingElements: pickN(STYLE_VOCAB, 1) },
        color: { score: randInt(50, 100), summary: 'Color choices track closely with this season\'s dominant palette.', trendingElements: pickN(COLOR_VOCAB, 2), missingElements: pickN(COLOR_VOCAB, 1) },
        fabric: { score: randInt(50, 100), summary: 'Fabric selection is on-trend for the current dataset.', trendingElements: pickN(FABRIC_VOCAB, 2), missingElements: pickN(FABRIC_VOCAB, 1) },
        season: { score: randInt(50, 100), summary: 'Seasonal alignment is strong for the upcoming cycle.', trendingElements: pickN(SEASON_VOCAB, 2), missingElements: pickN(SEASON_VOCAB, 1) },
      },
      colorDistribution: pickN(COLOR_VOCAB, 4).map((label) => ({ label, percentage: randInt(10, 40) })),
      categoryDistribution: pickN(FASHION_CATEGORY_VOCAB, 3).map((label) => ({ label, percentage: randInt(15, 50) })),
      fabricDistribution: pickN(FABRIC_VOCAB, 3).map((label) => ({ label, percentage: randInt(15, 50) })),
      seasonDistribution: pickN(SEASON_VOCAB, 3).map((label) => ({ label, percentage: randInt(15, 50) })),
      projectsAnalyzed: ownerProjects.length,
      provider: 'gemini',
      computedAt: daysAgo(randInt(0, 7)),
    });

    const historyPoints = randInt(3, 5);
    let score = overall - historyPoints * randInt(2, 6);
    for (let h = historyPoints; h >= 0; h--) {
      await TrendHistoryModel.create({
        ownerId: designerIds[i],
        overallScore: Math.min(100, Math.max(0, score)),
        confidence: randInt(70, 97),
        datasetVersion: `2026.${2 - Math.min(1, h)}`,
        projectsAnalyzed: Math.max(1, ownerProjects.length - h),
        computedAt: daysAgo(h * 18),
      });
      score += randInt(2, 7);
    }
    if (Math.random() < 0.3) {
      notificationEvents.push({
        recipientId: designerIds[i]!,
        actorId: null,
        category: 'trendpulse',
        type: 'trend_score_improved',
        title: 'Trend score improved',
        body: `Your TrendPulse score improved to ${overall} this cycle.`,
        link: '/trends',
        createdAt: daysAgo(randInt(0, 10)),
      });
    }
  }

  // --- Search analytics (trending searches) + search history --------------------------
  logger.info('Creating search analytics…');
  const trendingQueries: Array<{ query: string; category: 'all' | 'designers' | 'portfolios' | 'jobs' }> = [
    { query: 'bridal wear', category: 'portfolios' }, { query: 'streetwear', category: 'portfolios' },
    { query: 'sustainable fashion', category: 'all' }, { query: 'menswear designer', category: 'designers' },
    { query: 'embroidery', category: 'portfolios' }, { query: 'sherwani', category: 'portfolios' },
    { query: 'eveningwear', category: 'portfolios' }, { query: 'pattern maker', category: 'jobs' },
    { query: 'tailor', category: 'jobs' }, { query: 'handloom', category: 'all' },
    { query: 'resortwear', category: 'portfolios' }, { query: 'avant-garde', category: 'all' },
    { query: 'textile designer', category: 'designers' }, { query: 'mumbai designer', category: 'designers' },
    { query: 'minimalist', category: 'all' }, { query: 'vintage revival', category: 'portfolios' },
    { query: 'couture', category: 'all' }, { query: 'freelance designer', category: 'jobs' },
  ];
  await SearchAnalyticsModel.create(
    trendingQueries.map((q) => ({ query: q.query, category: q.category, count: randInt(8, 60), lastSearchedAt: daysAgo(randInt(0, 10)) })),
  );

  logger.info('Creating search history (profile views)…');
  const searchHistoryDocs = [];
  for (const recruiterId of recruiterIds) {
    for (const designerIdx of pickN(designerIds.map((_, i) => i), randInt(2, 6))) {
      searchHistoryDocs.push({
        userId: recruiterId,
        type: 'view' as const,
        entityType: 'designer' as const,
        entityId: designerIds[designerIdx],
        createdAt: daysAgo(randInt(0, 30)),
      });
    }
  }
  await SearchHistoryModel.create(searchHistoryDocs);

  // --- Notifications + notification groups --------------------------------------------
  // Every like/comment/follow/application/message pushed a candidate event
  // above — hundreds of them at this dataset's size. A real inbox this size
  // would group repeats ("8 people liked your post") rather than list every
  // single one, so a curated sample lands much closer to what a real,
  // moderately-active account would actually show than inserting all of them
  // (which would just be raw volume, not "curated, high-quality" data).
  const MAX_SAMPLED_NOTIFICATIONS = 35;
  const sampledEvents = pickN(notificationEvents, Math.min(MAX_SAMPLED_NOTIFICATIONS, notificationEvents.length)).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
  logger.info(`Creating ${sampledEvents.length} notifications (sampled from ${notificationEvents.length} candidate events)…`);
  let seq = 0;
  for (const event of sampledEvents) {
    seq++;
    const group = await NotificationGroupModel.create({
      recipientId: event.recipientId,
      groupKey: `seed-${seq}`,
      category: event.category,
      type: event.type,
      priority: 'normal',
      sampleActorIds: event.actorId ? [event.actorId] : [],
      title: event.title,
      body: event.body,
      link: event.link,
      lastEventAt: event.createdAt,
    });
    await NotificationModel.create({
      recipientId: event.recipientId,
      actorId: event.actorId,
      category: event.category,
      type: event.type,
      groupId: group._id,
      title: event.title,
      body: event.body,
      link: event.link,
      createdAt: event.createdAt,
    });
  }

  // --- Welcome notification for every designer, so nobody has a truly empty inbox ----
  for (let i = 0; i < designerIds.length; i++) {
    const group = await NotificationGroupModel.create({
      recipientId: designerIds[i],
      groupKey: `welcome-${i}`,
      category: 'auth',
      type: 'welcome',
      priority: 'normal',
      sampleActorIds: [],
      title: 'Welcome to SAWAAR',
      body: 'Your account is ready — upload your first portfolio project to get started.',
      link: '/portfolio',
      lastEventAt: designerUsers[i]!.createdAt,
    });
    await NotificationModel.create({
      recipientId: designerIds[i],
      actorId: null,
      category: 'auth',
      type: 'welcome',
      groupId: group._id,
      title: 'Welcome to SAWAAR',
      body: 'Your account is ready — upload your first portfolio project to get started.',
      link: '/portfolio',
      createdAt: designerUsers[i]!.createdAt,
    });
  }

  logger.info('\nSeed complete.');
  logger.info(`Designers: ${designerUsers.length}, Recruiters: ${recruiterUsers.length}`);
  logger.info(`Portfolio projects: ${projects.length}`);
  logger.info(`Posts: ${posts.length}`);
  logger.info(`Jobs: ${jobs.length}`);
  logger.info(`Collaborations: ${collaborations.length}`);
  logger.info(`Direct + group conversations: ${DIRECT_CONVO_COUNT + GROUP_CONVO_COUNT}`);
  logger.info(`Notifications: ${sampledEvents.length + designerIds.length}`);
  logger.info(`Job recommendations: ${recCount}`);
  logger.info(`Mentor recommendations: ${mentorDesignerIdxs.length}`);
  logger.info(`\nDemo login (any seeded user): <username>@sawaar.demo / ${DEMO_PASSWORD}`);
  logger.info(`e.g. priya_sharma@sawaar.demo / ${DEMO_PASSWORD}`);

  await disconnectDatabase();
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
