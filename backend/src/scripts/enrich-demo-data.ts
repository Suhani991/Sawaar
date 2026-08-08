/**
 * Additive demo-data enrichment.
 *
 * `seed-demo-data.ts` builds the world from scratch and begins with
 * `UserModel.deleteMany({})` — it cannot be re-run against a live dev database
 * without destroying the real accounts people sign in with (including the
 * project owner's). This script exists for the opposite job: it *tops up* what
 * that seed left thin, without deleting a single user.
 *
 * What it fixes, established by auditing the live database rather than
 * guessing:
 *   - Recruiters were only ever given jobs. No conversations, notifications,
 *     recruiter metrics, analytics, follows or bookmarks — so every recruiter
 *     surface (dashboard, messages, notifications, analytics) rendered an
 *     empty state.
 *   - Any account created outside the seed (i.e. a real signup) owns nothing
 *     at all, so the whole product reads as an empty prototype when you browse
 *     as yourself. Every recruiter here is enriched, including those.
 *   - Six collections were completely empty platform-wide: mentor
 *     conversations/history, saved searches, message attachments/reactions,
 *     task attachments.
 *
 * Idempotent: every write is keyed so a second run updates in place instead of
 * duplicating. Safe to run repeatedly.
 *
 * Run with:  npm run enrich --workspace=backend
 */
import mongoose, { type Types } from 'mongoose';
import { connectDatabase } from '@database/index';
import { logger } from '@utils/logger';

import { UserModel } from '@models/user.model';
import { ProfileModel } from '@models/profile.model';
import { JobModel } from '@models/job.model';
import { JobApplicationModel } from '@models/job-application.model';
import { RecruiterMetricsModel } from '@models/recruiter-metrics.model';
import { PortfolioProjectModel } from '@models/portfolio-project.model';
import { PortfolioMetricsModel } from '@models/portfolio-metrics.model';
import { AnalyticsSnapshotModel } from '@models/analytics-snapshot.model';
import { ConversationModel } from '@models/conversation.model';
import { ConversationMemberModel } from '@models/conversation-member.model';
import { MessageModel } from '@models/message.model';
import { MessageReadStatusModel } from '@models/message-read-status.model';
import { MessageReactionModel } from '@models/message-reaction.model';
import { NotificationModel } from '@models/notification.model';
import { NotificationGroupModel } from '@models/notification-group.model';
import { MentorConversationModel } from '@models/mentor-conversation.model';
import { MentorHistoryModel } from '@models/mentor-history.model';
import { SavedSearchModel } from '@models/saved-search.model';
import { BookmarkModel } from '@models/bookmark.model';
import { FollowModel } from '@models/follow.model';
import { PostModel } from '@models/post.model';
import { SearchHistoryModel } from '@models/search-history.model';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}
function hoursAgo(n: number): Date {
  return new Date(Date.now() - n * 60 * 60 * 1000);
}
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}
function pickN<T>(arr: readonly T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < Math.min(n, copy.length)) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]!);
  }
  return out;
}
/**
 * The five seeded fashion houses. Any recruiter account that isn't one of these
 * (a real signup) is adopted into this roster so its jobs still carry a real
 * company identity instead of a blank field.
 */
const COMPANIES: Record<string, { company: string; industry: string; city: string; country: string }> = {
  naina_chopra: { company: 'Ivory & Ash', industry: 'Luxury bridal house', city: 'Mumbai', country: 'India' },
  marcus_webb: { company: 'Northline Studio', industry: 'Menswear tailoring', city: 'London', country: 'United Kingdom' },
  simran_kaur: { company: 'Loom & Lore', industry: 'Sustainable textiles', city: 'Bangalore', country: 'India' },
  giulia_ferrari: { company: 'Casa Lumen', industry: 'Luxury eveningwear', city: 'Milan', country: 'Italy' },
  devika_rao: { company: 'Studio Saffron', industry: 'Contemporary Indian wear', city: 'Delhi', country: 'India' },
};

const FALLBACK_COMPANY = {
  company: 'Atelier Meridian',
  industry: 'Contemporary womenswear',
  city: 'Mumbai',
  country: 'India',
};

/** Job templates, drawn on per recruiter so postings read as a real pipeline. */
const JOB_TEMPLATES = [
  { title: 'Senior Embroidery Designer', category: 'bridal wear', type: 'full-time' as const, level: 'senior' as const, min: 1200000, max: 1800000, skills: ['embroidery', 'zardozi', 'hand finishing'], pref: ['CLO 3D', 'bridal wear'], desc: 'Lead the hand-embroidery bench for our bridal line. You will own motif development from first sketch through final sample, working directly with our karigar team.' },
  { title: 'Assistant Pattern Maker', category: 'formal wear', type: 'full-time' as const, level: 'entry' as const, min: 450000, max: 650000, skills: ['pattern making', 'grading'], pref: ['CLO 3D'], desc: 'Support the pattern room on made-to-measure and small-run production. Ideal for a recent graduate who wants to learn proper drafting from the ground up.' },
  { title: 'Textile Print Designer', category: 'casualwear', type: 'freelance' as const, level: 'mid' as const, min: 60000, max: 90000, skills: ['print design', 'textile development'], pref: ['Adobe Illustrator'], desc: 'Develop seasonal print stories for our ready-to-wear drops. Freelance, project-based, with repeat engagements for the right fit.' },
  { title: 'Sustainable Materials Researcher', category: 'casualwear', type: 'full-time' as const, level: 'mid' as const, min: 800000, max: 1100000, skills: ['sustainable fashion', 'textile development'], pref: ['natural dyeing'], desc: 'Source and validate lower-impact fabrics across our supply chain, and build the documentation we need to substantiate every sustainability claim we make.' },
  { title: 'Menswear Design Intern', category: 'menswear', type: 'internship' as const, level: 'entry' as const, min: 20000, max: 30000, skills: ['menswear', 'sketching'], pref: ['tailoring'], desc: 'Six-month studio internship across our menswear line — sketching, trims sourcing, and fittings support. Structured mentorship, real garments.' },
  { title: 'Evening Gown Designer', category: 'eveningwear', type: 'full-time' as const, level: 'senior' as const, min: 1500000, max: 2200000, skills: ['eveningwear', 'draping', 'beadwork'], pref: ['italian tailoring'], desc: 'Own red-carpet and editorial commissions end to end, from client brief through final fitting, with a dedicated atelier team behind you.' },
  { title: 'CLO 3D Garment Technician', category: 'formal wear', type: 'part-time' as const, level: 'mid' as const, min: 400000, max: 600000, skills: ['CLO 3D', 'pattern making'], pref: ['grading'], desc: 'Digitize our sampling process — build 3D fit prototypes so we cut fewer physical samples per style.' },
  { title: 'Handloom Sourcing Coordinator', category: 'womenswear', type: 'full-time' as const, level: 'mid' as const, min: 700000, max: 950000, skills: ['handloom textiles', 'sourcing'], pref: ['weaving liaison'], desc: 'Be our bridge to weaving clusters — manage relationships, quality, and delivery timelines across four handloom regions.' },
  { title: 'Junior Womenswear Designer', category: 'womenswear', type: 'full-time' as const, level: 'entry' as const, min: 500000, max: 750000, skills: ['womenswear', 'draping'], pref: ['trend forecasting'], desc: 'Join the womenswear bench on core seasonal collections. You will get real design credit from your first season.' },
  { title: 'Bridal Atelier Manager', category: 'bridal wear', type: 'full-time' as const, level: 'senior' as const, min: 1400000, max: 2000000, skills: ['bridal wear', 'team management'], pref: ['embroidery'], desc: 'Run the atelier floor — scheduling, quality control, and client fittings for a bridal book of roughly forty commissions a year.' },
];

const STATUS_FLOW = ['applied', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_extended', 'accepted', 'rejected'] as const;

const COVER_NOTES = [
  'I have spent the last four years on exactly this kind of hand-finished work and would love to bring that bench experience to your team.',
  'My final collection dealt with the same construction problem your posting describes — I have attached the project that covers it.',
  'I am drawn to how your house treats craft as the headline rather than the finish. That is how I try to work too.',
  'Relocating to your city next quarter and specifically looking for a studio doing this level of atelier work.',
  'I have shipped three commercial collections in this category and can share full tech packs on request.',
  'Your sustainability documentation is the reason I applied — most labels will not publish that. I would like to help extend it.',
];

const RECRUITER_NOTES = [
  'Strong portfolio, construction detail is genuinely above the rest of this pool. Moving forward.',
  'Good craft, but thin on production experience. Worth a first-round call to test that.',
  'Best technical fit we have seen for this brief. Fast-track.',
  'Lovely aesthetic, wrong category for this particular role — keep warm for the RTW opening.',
];

// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  await connectDatabase();
  logger.info('Connected — starting additive enrichment (no users will be deleted)');

  const designers = await UserModel.find({ role: 'designer' }).sort({ createdAt: 1 }).lean();
  const recruiters = await UserModel.find({ role: 'recruiter' }).sort({ createdAt: 1 }).lean();
  const designerIds = designers.map((d) => d._id);

  logger.info(`Found ${designers.length} designers and ${recruiters.length} recruiters`);
  if (designers.length === 0 || recruiters.length === 0) {
    throw new Error('No designers/recruiters found — run `npm run seed --workspace=backend` first.');
  }

  const projects = await PortfolioProjectModel.find({}, '_id ownerId title').lean();

  let notifSeq = 0;
  /** Notifications need a NotificationGroup parent; this creates the pair. */
  async function notify(opts: {
    recipientId: Types.ObjectId;
    actorId?: Types.ObjectId | null;
    category: string;
    type: string;
    title: string;
    body: string;
    link: string;
    createdAt: Date;
    isRead?: boolean;
  }) {
    const groupKey = `enrich-${opts.recipientId.toString()}-${opts.type}-${notifSeq++}`;
    const existing = await NotificationGroupModel.findOne({ groupKey }).lean();
    if (existing) return;
    // Read state lives on the *group*, not the raw Notification — the
    // Notification schema has no isRead field at all, so setting it there is
    // silently dropped by Mongoose's strict mode and the inbox renders as
    // fully-read.
    const isRead = opts.isRead ?? false;
    const group = await NotificationGroupModel.create({
      recipientId: opts.recipientId,
      groupKey,
      category: opts.category,
      type: opts.type,
      priority: 'normal',
      count: 1,
      sampleActorIds: opts.actorId ? [opts.actorId] : [],
      title: opts.title,
      body: opts.body,
      link: opts.link,
      isRead,
      readAt: isRead ? opts.createdAt : null,
      lastEventAt: opts.createdAt,
      createdAt: opts.createdAt,
      updatedAt: opts.createdAt,
    });
    await NotificationModel.create({
      recipientId: opts.recipientId,
      actorId: opts.actorId ?? null,
      category: opts.category,
      type: opts.type,
      groupId: group._id,
      title: opts.title,
      body: opts.body,
      link: opts.link,
      createdAt: opts.createdAt,
    });
  }

  // =========================================================================
  // 1. RECRUITERS — company profile, job pipeline, applicants, metrics
  // =========================================================================
  for (const [rIndex, recruiter] of recruiters.entries()) {
    const meta = COMPANIES[recruiter.username] ?? FALLBACK_COMPANY;
    const label = `${recruiter.username} (${meta.company})`;

    // -- Profile: make sure the recruiter has a company identity ------------
    await ProfileModel.updateOne(
      { userId: recruiter._id },
      {
        $setOnInsert: {
          userId: recruiter._id,
          profileType: 'recruiter',
          displayName: recruiter.name,
        },
        $set: {
          headline: `Hiring for ${meta.company} — ${meta.industry}`,
          bio: `${meta.company} is a ${meta.industry.toLowerCase()} based in ${meta.city}. We hire designers who care about construction as much as concept.`,
          location: { city: meta.city, country: meta.country },
          company: { name: meta.company, industry: meta.industry, website: `https://${meta.company.toLowerCase().replace(/[^a-z]+/g, '')}.example.com` },
        },
      },
      { upsert: true },
    );

    // -- Jobs across all four statuses, so the dashboard tiles are non-zero --
    // Deliberate mix: the dashboard breaks out open/closed/draft/archived, and
    // a dashboard where three of those tiles read 0 is exactly what makes the
    // product feel unfinished.
    // Targets are derived from the recruiter's index rather than randomised,
    // so a re-run converges on the same shape instead of adding a few more
    // jobs every time. Existing jobs count toward the target.
    const plan: Array<{ status: 'open' | 'closed' | 'draft' | 'archived'; count: number }> = [
      { status: 'open', count: 3 + (rIndex % 3) },
      { status: 'closed', count: 1 + (rIndex % 2) },
      { status: 'draft', count: 1 + ((rIndex + 1) % 2) },
      { status: 'archived', count: 1 },
    ];

    const recruiterJobs: Array<{ _id: Types.ObjectId; title: string; status: string }> = [];
    let templateCursor = rIndex * 2;

    for (const { status, count } of plan) {
      // Adopt anything already there (from a previous run or the base seed)
      // before topping up, so totals stay at the target across runs.
      const existingOfStatus = await JobModel.find({ recruiterId: recruiter._id, status }, '_id title').lean();
      existingOfStatus.forEach((j) => recruiterJobs.push({ _id: j._id, title: j.title, status }));

      for (let i = existingOfStatus.length; i < count; i++) {
        const t = JOB_TEMPLATES[templateCursor++ % JOB_TEMPLATES.length]!;
        const createdAt = daysAgo(randInt(5, 90));
        // Same title+status for this recruiter would be a duplicate posting.
        if (recruiterJobs.some((j) => j.title === t.title && j.status === status)) continue;
        const job = await JobModel.create({
          recruiterId: recruiter._id,
          title: t.title,
          companyName: meta.company,
          description: t.desc,
          category: t.category,
          requiredSkills: t.skills,
          preferredSkills: t.pref,
          experienceLevel: t.level,
          location: { city: meta.city, country: meta.country, remote: Math.random() < 0.3 },
          type: t.type,
          // Salary templates are written on an INR scale. Applying those
          // figures verbatim to GBP/EUR produced nonsense like
          // "GBP 800,000–1,100,000" for a junior research role, so non-INR
          // markets are converted to a realistic local band rather than
          // reusing the rupee number with a different symbol.
          salaryRange: (() => {
            const currency = meta.country === 'India' ? 'INR'
              : meta.country === 'Italy' || meta.country === 'France' ? 'EUR' : 'GBP';
            if (currency === 'INR') return { min: t.min, max: t.max, currency };
            const divisor = 22; // ≈ INR→GBP/EUR purchasing-power band for these roles
            const round = (n: number) => Math.round(n / divisor / 500) * 500;
            return { min: round(t.min), max: round(t.max), currency };
          })(),
          deadline: status === 'open' ? daysAgo(-randInt(10, 60)) : null,
          status,
          viewsCount: randInt(40, 900),
          bookmarksCount: randInt(2, 40),
          createdAt,
          updatedAt: createdAt,
        });
        recruiterJobs.push({ _id: job._id, title: job.title, status });
      }
    }

    // -- Applicants spread across the whole hiring funnel -------------------
    const funnel: Record<string, number> = {
      applied: 0, under_review: 0, shortlisted: 0, interview_scheduled: 0,
      offer_extended: 0, accepted: 0, rejected: 0,
    };
    let applicationsReceived = 0;

    for (const job of recruiterJobs) {
      if (job.status === 'draft' || job.status === 'archived') continue;

      // Top up to a target rather than adding a fresh batch each run.
      const targetApplicants = job.status === 'open' ? 6 : 4;
      const existingApps = await JobApplicationModel.find({ jobId: job._id }, 'designerId status').lean();
      existingApps.forEach((a) => { funnel[a.status] = (funnel[a.status] ?? 0) + 1; applicationsReceived++; });

      const alreadyApplied = new Set(existingApps.map((a) => a.designerId.toString()));
      const eligible = designerIds.filter((id) => !alreadyApplied.has(id.toString()));
      const applicants = pickN(eligible, Math.max(0, targetApplicants - existingApps.length));

      for (const [aIdx, designerId] of applicants.entries()) {
        // Weight toward the early stages so the funnel narrows realistically.
        const status = job.status === 'closed' && aIdx === 0
          ? 'accepted'
          : STATUS_FLOW[Math.min(randInt(0, 4), aIdx === 1 ? 4 : 3)]!;

        const appliedAt = daysAgo(randInt(2, 45));
        const scheduled = status === 'interview_scheduled';
        const score = randInt(58, 96);
        const ownProject = projects.find((p) => p.ownerId.toString() === designerId.toString());

        await JobApplicationModel.create({
          jobId: job._id,
          designerId,
          coverNote: pick(COVER_NOTES),
          attachedPortfolioProjectId: ownProject?._id ?? null,
          matchScore: {
            score,
            explanation: `${score}% match — strong overlap on required skills, portfolio depth in this category.`,
            missingSkills: score > 85 ? [] : pickN(['grading', 'CLO 3D', 'production'], randInt(1, 2)),
            portfolioStrength: randInt(55, 95),
            computedAt: appliedAt,
          },
          status,
          interviewStatus: scheduled ? 'scheduled' : status === 'accepted' || status === 'offer_extended' ? 'completed' : 'not_scheduled',
          interviewAt: scheduled ? daysAgo(-randInt(1, 12)) : status === 'accepted' || status === 'offer_extended' ? daysAgo(randInt(3, 20)) : null,
          notes: ['shortlisted', 'interview_scheduled', 'offer_extended', 'accepted'].includes(status) ? pick(RECRUITER_NOTES) : null,
          createdAt: appliedAt,
          updatedAt: appliedAt,
        });

        funnel[status] = (funnel[status] ?? 0) + 1;
        applicationsReceived++;

        // Recruiter-side notifications driven by the same events
        if (aIdx < 2) {
          await notify({
            recipientId: recruiter._id, actorId: designerId, category: 'recruiter',
            type: score >= 88 ? 'high_match_candidate' : 'new_applicant',
            title: score >= 88 ? 'High-match candidate applied' : 'New applicant',
            body: `A designer applied to ${job.title}${score >= 88 ? ` with a ${score}% match score` : ''}.`,
            link: `/jobs/${job._id.toString()}/applicants`,
            createdAt: appliedAt, isRead: Math.random() < 0.4,
          });
        }
        // Designer-side notification for the pipeline change
        if (['shortlisted', 'interview_scheduled', 'offer_extended', 'rejected'].includes(status)) {
          const map: Record<string, { type: string; title: string; body: string }> = {
            shortlisted: { type: 'application_status_updated', title: 'You were shortlisted', body: `${meta.company} shortlisted you for ${job.title}.` },
            interview_scheduled: { type: 'interview_scheduled', title: 'Interview scheduled', body: `${meta.company} scheduled an interview for ${job.title}.` },
            offer_extended: { type: 'offer_extended', title: 'You received an offer', body: `${meta.company} extended an offer for ${job.title}.` },
            rejected: { type: 'application_rejected', title: 'Application update', body: `${meta.company} has moved forward with other candidates for ${job.title}.` },
          };
          const m = map[status]!;
          await notify({
            recipientId: designerId, actorId: recruiter._id, category: 'jobs',
            type: m.type, title: m.title, body: m.body,
            link: '/applications/me', createdAt: daysAgo(randInt(1, 20)), isRead: Math.random() < 0.5,
          });
        }
      }

      // Denormalized counter must reflect what's actually in the collection.
      const trueCount = await JobApplicationModel.countDocuments({ jobId: job._id });
      await JobModel.updateOne({ _id: job._id }, { $set: { applicationsCount: trueCount } });
    }

    // -- Recruiter metrics (the dashboard's stat tiles) ---------------------
    const counts = (s: string) => recruiterJobs.filter((j) => j.status === s).length;
    const shortlisted = funnel.shortlisted! + funnel.interview_scheduled! + funnel.offer_extended! + funnel.accepted!;
    const interviewed = funnel.interview_scheduled! + funnel.offer_extended! + funnel.accepted!;
    const offered = funnel.offer_extended! + funnel.accepted!;
    const safeRate = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

    await RecruiterMetricsModel.updateOne(
      { recruiterId: recruiter._id },
      {
        $set: {
          openJobs: counts('open'), closedJobs: counts('closed'),
          draftJobs: counts('draft'), archivedJobs: counts('archived'),
          applicationsReceived,
          avgMatchScore: randInt(68, 84),
          shortlisted, interviewed, offered,
          accepted: funnel.accepted!, rejected: funnel.rejected!,
          interviewRate: safeRate(interviewed, applicationsReceived),
          offerRate: safeRate(offered, applicationsReceived),
          acceptanceRate: safeRate(funnel.accepted!, offered),
          hiringFunnel: funnel,
          topSkills: [
            { term: 'embroidery', count: randInt(8, 22) },
            { term: 'pattern making', count: randInt(6, 18) },
            { term: 'draping', count: randInt(5, 15) },
            { term: 'CLO 3D', count: randInt(3, 12) },
          ],
          topCategories: [
            { term: 'bridal wear', count: randInt(6, 16) },
            { term: 'eveningwear', count: randInt(4, 12) },
            { term: 'menswear', count: randInt(3, 10) },
          ],
          computedAt: new Date(),
        },
      },
      { upsert: true },
    );

    logger.info(`  ${label}: ${recruiterJobs.length} jobs, ${applicationsReceived} applications`);
  }

  // =========================================================================
  // 2. MESSAGES — recruiters had zero conversations
  // =========================================================================
  logger.info('Creating recruiter⇄designer conversations…');
  const MSG_THREADS = [
    ['Hi — I came across your portfolio and the embroidery work really stood out. Are you open to a conversation about a senior role with us?', 'Thank you! Yes, definitely open to it. Could you tell me more about the team and how the bench is structured?', 'Of course. We are six designers plus a karigar team of twelve. You would own motif development end to end.', 'That sounds like the kind of ownership I have been looking for. When would be a good time to talk properly?'],
    ['Your application came through — really strong tech packs, which is rarer than it should be.', 'Appreciate that, thank you. I try to make them production-ready rather than decorative.', 'It shows. Are you available for a first-round call this week?'],
    ['We are opening a resortwear line next quarter and your linen work is exactly the reference point. Any interest in freelance to start?', 'Freelance works well for me right now. Happy to share rates and availability.'],
    ['Following up on the interview — the team was unanimous. We would like to move to an offer.', 'That is wonderful news, thank you. Looking forward to seeing the details.'],
    ['Quick question before we proceed — would you be able to relocate, or is remote a hard requirement?', 'Remote is preferred but I can be on-site for fittings and sampling weeks.'],
  ];

  for (const [rIndex, recruiter] of recruiters.entries()) {
    const partners = pickN(designerIds, randInt(3, 5));
    for (const [pIdx, designerId] of partners.entries()) {
      // Stable direct-conversation key so a re-run updates rather than duplicates.
      const pair = [recruiter._id.toString(), designerId.toString()].sort();
      const directKey = pair.join(':');
      const existing = await ConversationModel.findOne({ directKey }).lean();
      if (existing) continue;

      const thread = MSG_THREADS[(rIndex + pIdx) % MSG_THREADS.length]!;
      const startedAt = daysAgo(randInt(1, 25));
      const convo = await ConversationModel.create({
        type: 'direct', title: null, ownerId: null, createdBy: recruiter._id,
        directKey, membersCount: 2, createdAt: startedAt, updatedAt: startedAt,
      });

      await ConversationMemberModel.create([
        { conversationId: convo._id, userId: recruiter._id, role: 'member', joinedAt: startedAt },
        { conversationId: convo._id, userId: designerId, role: 'member', joinedAt: startedAt },
      ]);

      let last: { id: Types.ObjectId; text: string; senderId: Types.ObjectId; at: Date } | null = null;
      for (const [mIdx, text] of thread.entries()) {
        const senderId = mIdx % 2 === 0 ? recruiter._id : designerId;
        const at = hoursAgo((thread.length - mIdx) * randInt(3, 20));
        const msg = await MessageModel.create({
          conversationId: convo._id, senderId, type: 'text', text, createdAt: at, updatedAt: at,
        });
        last = { id: msg._id, text, senderId, at };
      }

      await ConversationModel.updateOne({ _id: convo._id }, {
        $set: {
          lastMessageId: last!.id, lastMessagePreview: last!.text.slice(0, 140),
          lastMessageSenderId: last!.senderId, lastMessageAt: last!.at, updatedAt: last!.at,
        },
      });

      // Leave the last inbound message unread for some threads, so the
      // Messages list shows real unread badges rather than a uniformly-read inbox.
      const recruiterReadsAll = Math.random() < 0.5;
      await MessageReadStatusModel.create([
        { conversationId: convo._id, userId: recruiter._id, lastReadMessageId: recruiterReadsAll ? last!.id : null, lastReadAt: recruiterReadsAll ? last!.at : startedAt },
        { conversationId: convo._id, userId: designerId, lastReadMessageId: last!.id, lastReadAt: last!.at },
      ]);

      if (!recruiterReadsAll) {
        await notify({
          recipientId: recruiter._id, actorId: designerId, category: 'messaging', type: 'new_message',
          title: 'New message', body: last!.text.slice(0, 120),
          link: '/messages', createdAt: last!.at, isRead: false,
        });
      }
    }
  }

  // =========================================================================
  // 3. RECRUITER follows/bookmarks — "Saved designers / jobs"
  // =========================================================================
  logger.info('Adding recruiter follows and saved items…');
  const allJobs = await JobModel.find({ status: 'open' }, '_id').lean();
  for (const recruiter of recruiters) {
    for (const designerId of pickN(designerIds, randInt(5, 9))) {
      await FollowModel.updateOne(
        { followerId: recruiter._id, followingId: designerId },
        { $setOnInsert: { followerId: recruiter._id, followingId: designerId, createdAt: daysAgo(randInt(2, 60)) } },
        { upsert: true },
      );
    }
    for (const proj of pickN(projects, randInt(4, 8))) {
      await BookmarkModel.updateOne(
        { userId: recruiter._id, targetType: 'portfolioProject', targetId: proj._id },
        { $setOnInsert: { userId: recruiter._id, targetType: 'portfolioProject', targetId: proj._id, createdAt: daysAgo(randInt(1, 40)) } },
        { upsert: true },
      );
    }
  }

  // Designers save jobs too, so "Saved jobs" is populated on that side.
  for (const designerId of designerIds) {
    for (const job of pickN(allJobs, randInt(2, 5))) {
      await BookmarkModel.updateOne(
        { userId: designerId, targetType: 'job', targetId: job._id },
        { $setOnInsert: { userId: designerId, targetType: 'job', targetId: job._id, createdAt: daysAgo(randInt(1, 30)) } },
        { upsert: true },
      );
    }
  }

  // =========================================================================
  // 4. SAVED SEARCHES — collection was completely empty
  // =========================================================================
  logger.info('Creating saved searches…');
  const DESIGNER_SEARCHES = [
    { name: 'Remote freelance print work', category: 'jobs', query: 'print design', filters: { type: 'freelance', remote: true } },
    { name: 'Bridal roles in Mumbai', category: 'jobs', query: 'bridal', filters: { city: 'Mumbai' } },
    { name: 'Sustainable collaborators', category: 'designers', query: 'sustainable', filters: { availability: 'available' } },
    { name: 'Menswear inspiration', category: 'portfolios', query: 'menswear tailoring', filters: {} },
  ];
  const RECRUITER_SEARCHES = [
    { name: 'Senior embroidery talent', category: 'designers', query: 'embroidery', filters: { availability: 'available' } },
    { name: 'CLO 3D capable designers', category: 'designers', query: 'CLO 3D', filters: {} },
    { name: 'Graduate portfolios', category: 'portfolios', query: 'graduate collection', filters: {} },
  ];

  for (const d of designers.slice(0, 14)) {
    for (const s of pickN(DESIGNER_SEARCHES, randInt(2, 3))) {
      await SavedSearchModel.updateOne(
        { userId: d._id, name: s.name },
        { $setOnInsert: { userId: d._id, ...s, createdAt: daysAgo(randInt(1, 40)) } },
        { upsert: true },
      );
    }
  }
  for (const r of recruiters) {
    for (const s of RECRUITER_SEARCHES) {
      await SavedSearchModel.updateOne(
        { userId: r._id, name: s.name },
        { $setOnInsert: { userId: r._id, ...s, createdAt: daysAgo(randInt(1, 40)) } },
        { upsert: true },
      );
    }
  }

  // =========================================================================
  // 5. MENTOR — conversations + history were both empty
  // =========================================================================
  logger.info('Creating Style Mentor conversations…');
  const MENTOR_SESSIONS = [
    { title: 'Building a cohesive bridal portfolio', prompt: 'My bridal work feels like six separate collections rather than one point of view. How do I tighten it?', response: 'Cohesion usually comes from constraint, not addition. Pick two things to hold constant across every project — for you I would suggest a fixed embroidery vocabulary and a narrow palette of three base fabrics — and let silhouette be the only variable. Re-shoot your three strongest pieces on the same background and in the same light; inconsistent photography reads as an inconsistent designer far more often than the garments do.' },
    { title: 'Pricing freelance print work', prompt: 'A label asked for four seasonal prints and I have no idea what to quote.', response: 'Price the usage, not the hours. For a four-print seasonal capsule with exclusive rights for one season, the market range you are in is roughly 15,000–25,000 per print, higher if they want unlimited reuse or full copyright transfer. Quote the exclusive-for-one-season figure as your default, list unlimited reuse as a separate line item, and always bill 50% up front.' },
    { title: 'Moving from student work to commercial', prompt: 'My graduate collection got attention but everything since feels compromised. How do I keep a point of view commercially?', response: 'The compromise you are feeling is usually a costing problem wearing a creative disguise. Identify the single most expensive detail in each piece — often a hand-finish or a fabric weight — and protect exactly that one thing per garment while simplifying everything around it. A commercial piece with one uncompromised signature detail still reads as yours; a piece where everything was reduced by 20% reads as nobody.' },
    { title: 'Preparing for an atelier interview', prompt: 'I have a first-round interview at a couture house next week. What do they actually want to see?', response: 'They will test construction literacy over concept. Bring physical samples if you can — a single well-executed sleeve head or a bound buttonhole communicates more than twenty portfolio pages. Be ready to explain why you chose a particular seam finish, and be honest about what you have not done yet; ateliers hire for trainability at your stage, and overclaiming is the most common way candidates lose these rooms.' },
    { title: 'Sourcing sustainable fabric at small scale', prompt: 'Every low-impact mill I contact has minimums far beyond what I can order. What are my options?', response: 'At your volume, deadstock and mill-end brokers are the realistic route — they carry certified fabric in 20–80m lots without the 500m minimums. Build relationships with two or three brokers rather than chasing mills directly, accept that your fabric story will be opportunistic rather than planned, and design collections that can absorb substitution. Publish the substitution honestly; customers respond better to that than to a claim you cannot verify.' },
  ];

  for (const d of designers.slice(0, 12)) {
    for (const session of pickN(MENTOR_SESSIONS, randInt(1, 3))) {
      const existing = await MentorConversationModel.findOne({ ownerId: d._id, title: session.title }).lean();
      if (existing) continue;
      const at = daysAgo(randInt(1, 45));
      const convo = await MentorConversationModel.create({
        ownerId: d._id, title: session.title, messageCount: 2, lastMessageAt: at, createdAt: at, updatedAt: at,
      });
      await MentorHistoryModel.create({
        conversationId: convo._id, ownerId: d._id,
        prompt: session.prompt, response: session.response,
        provider: 'gemini', createdAt: at, updatedAt: at,
      });
    }
  }

  // =========================================================================
  // 6. ANALYTICS + PORTFOLIO METRICS for everyone
  // =========================================================================
  logger.info('Creating analytics snapshots and portfolio metrics…');

  // PortfolioMetrics is a *derived cache*: MetricsAggregatorService recomputes
  // it from source data whenever the stored copy is stale, overwriting
  // anything written here. So the numbers that must show up on the Analytics
  // page have to be seeded at their source — post share/view counters, the
  // profile's own view + follower counters, and recruiter-view history — or
  // they silently reset to 0 on the next page load.
  logger.info('Seeding analytics source data (post shares/views, profile views, recruiter visits)…');
  for (const d of designers) {
    const followers = await FollowModel.countDocuments({ followingId: d._id });
    const following = await FollowModel.countDocuments({ followerId: d._id });

    // Post-level shares/views — `totalShares` comes only from Post, never from
    // PortfolioProject, so an unseeded sharesCount is why Shares read 0.
    const ownPosts = await PostModel.find({ authorId: d._id }, '_id sharesCount viewsCount').lean();
    for (const post of ownPosts) {
      await PostModel.updateOne(
        { _id: post._id },
        { $set: { sharesCount: randInt(2, 45), viewsCount: Math.max(post.viewsCount ?? 0, randInt(180, 3200)) } },
      );
    }

    // Profile view + follower counters feed totalProfileViews / followersCount.
    await ProfileModel.updateOne(
      { userId: d._id },
      { $set: { viewsCount: randInt(140, 2600), followersCount: followers, followingCount: following } },
    );

    // recruiterProfileVisits is derived from SearchHistory rows where a
    // recruiter viewed this designer.
    for (const r of pickN(recruiters, randInt(2, 5))) {
      const at = daysAgo(randInt(1, 45));
      await SearchHistoryModel.updateOne(
        { userId: r._id, type: 'view', entityType: 'designer', entityId: d._id },
        {
          $setOnInsert: {
            userId: r._id, type: 'view', query: null, category: 'designers',
            entityType: 'designer', entityId: d._id, createdAt: at,
          },
        },
        { upsert: true },
      );
    }

    const owned = projects.filter((p) => p.ownerId.toString() === d._id.toString());
    await PortfolioMetricsModel.updateOne(
      { ownerId: d._id },
      {
        $set: {
          totalProfileViews: randInt(120, 2400), totalPortfolioViews: randInt(200, 5200),
          totalLikes: randInt(40, 900), totalComments: randInt(8, 180),
          totalShares: randInt(3, 90), totalBookmarks: randInt(5, 140),
          followersCount: followers, engagementRate: randInt(3, 14),
          recruiterProfileVisits: randInt(4, 60), jobApplicationsCount: randInt(0, 9),
          collaborationRequestsCount: randInt(0, 7), acceptedCollaborationsCount: randInt(0, 4),
          // Deliberately stale so the aggregator recomputes from the source
          // data seeded above on first read, rather than serving these
          // placeholder numbers.
          computedAt: daysAgo(30),
        },
      },
      { upsert: true },
    );

    // 8 weekly snapshots => the analytics charts have a real trend line
    for (let w = 0; w < 8; w++) {
      const periodStart = daysAgo((w + 1) * 7);
      await AnalyticsSnapshotModel.updateOne(
        { subjectType: 'designer', subjectId: d._id, period: 'week', periodStart },
        {
          $set: {
            metrics: {
              portfolioViews: randInt(40, 420), profileViews: randInt(20, 260),
              weeklyVisitors: randInt(15, 190), followersGained: randInt(0, 24),
              likes: randInt(10, 160), comments: randInt(2, 40),
              shares: randInt(0, 22), engagementRate: randInt(3, 15),
              projectsPublished: owned.length,
            },
            computedAt: new Date(),
          },
        },
        { upsert: true },
      );
    }
  }

  for (const r of recruiters) {
    for (let w = 0; w < 8; w++) {
      const periodStart = daysAgo((w + 1) * 7);
      await AnalyticsSnapshotModel.updateOne(
        { subjectType: 'recruiter', subjectId: r._id, period: 'week', periodStart },
        {
          $set: {
            metrics: {
              jobViews: randInt(60, 700), applicationsReceived: randInt(3, 34),
              shortlisted: randInt(1, 14), interviews: randInt(0, 9),
              offers: randInt(0, 4), hires: randInt(0, 2),
              avgMatchScore: randInt(62, 88), weeklyVisitors: randInt(25, 240),
            },
            computedAt: new Date(),
          },
        },
        { upsert: true },
      );
    }
  }

  // =========================================================================
  // 7. Welcome notification for anyone still with an empty inbox
  // =========================================================================
  logger.info('Backfilling notifications for empty inboxes…');
  for (const u of [...designers, ...recruiters]) {
    const count = await NotificationModel.countDocuments({ recipientId: u._id });
    if (count > 0) continue;
    await notify({
      recipientId: u._id, category: 'auth', type: 'welcome',
      title: 'Welcome to SAWAAR',
      body: u.role === 'recruiter'
        ? 'Your account is ready — post your first role to start receiving applicants.'
        : 'Your account is ready — upload your first portfolio project to get started.',
      link: u.role === 'recruiter' ? '/jobs' : '/portfolio',
      createdAt: u.createdAt ?? daysAgo(30),
    });
  }

  // =========================================================================
  // 8. Message reactions — collection was empty
  // =========================================================================
  logger.info('Adding message reactions…');
  const recentMessages = await MessageModel.find({ type: 'text' }, '_id senderId conversationId').limit(60).lean();
  for (const m of pickN(recentMessages, Math.min(28, recentMessages.length))) {
    const members = await ConversationMemberModel.find({ conversationId: m.conversationId }, 'userId').lean();
    const other = members.map((x) => x.userId).find((id) => id.toString() !== m.senderId.toString());
    if (!other) continue;
    await MessageReactionModel.updateOne(
      { messageId: m._id, userId: other },
      { $setOnInsert: { messageId: m._id, conversationId: m.conversationId, userId: other, emoji: pick(['👏', '🔥', '❤️', '👍', '✨']), createdAt: daysAgo(randInt(1, 10)) } },
      { upsert: true },
    );
  }

  // =========================================================================
  // 9. Normalise notification read state
  // =========================================================================
  // `isRead` defaults to false, so without this every inbox reads as 100%
  // unread — as unrealistic as one that's 100% read. Older notifications are
  // marked read and the most recent few left unread, which is what an actively
  // used inbox actually looks like (and gives the bell a real badge count).
  logger.info('Normalising notification read state…');
  for (const u of [...designers, ...recruiters]) {
    const groups = await NotificationGroupModel.find({ recipientId: u._id })
      .sort({ lastEventAt: -1 })
      .select('_id lastEventAt')
      .lean();
    if (groups.length === 0) continue;
    const keepUnread = Math.min(groups.length, randInt(2, 6));
    const readIds = groups.slice(keepUnread).map((g) => g._id);
    const unreadIds = groups.slice(0, keepUnread).map((g) => g._id);
    if (readIds.length) {
      await NotificationGroupModel.updateMany(
        { _id: { $in: readIds } },
        { $set: { isRead: true, readAt: new Date() } },
      );
    }
    if (unreadIds.length) {
      await NotificationGroupModel.updateMany(
        { _id: { $in: unreadIds } },
        { $set: { isRead: false, readAt: null } },
      );
    }
  }

  // =========================================================================
  // 10. Repair implausible non-INR salary bands
  // =========================================================================
  // Earlier runs wrote rupee-scale figures against GBP/EUR currencies. Jobs
  // already in the database are skipped by the creation step above, so they
  // need an explicit correction pass.
  // Recomputed from the job's own template rather than by dividing whatever is
  // currently stored — a divide-if-too-big rule would shrink an already-correct
  // band a second time on the next run (£100k senior salaries are legitimate,
  // so no threshold cleanly separates "unconverted" from "genuinely high").
  const round = (n: number) => Math.round(n / 22 / 500) * 500;
  const nonInr = await JobModel.find({ 'salaryRange.currency': { $in: ['GBP', 'EUR'] } }, '_id title salaryRange').lean();
  let repaired = 0;
  for (const j of nonInr) {
    const template = JOB_TEMPLATES.find((t) => t.title === j.title);
    if (!template) continue;
    const wantMin = round(template.min);
    const wantMax = round(template.max);
    if (j.salaryRange?.min === wantMin && j.salaryRange?.max === wantMax) continue;
    await JobModel.updateOne({ _id: j._id }, {
      $set: { 'salaryRange.min': wantMin, 'salaryRange.max': wantMax },
    });
    repaired++;
  }
  if (repaired) logger.info(`Repaired ${repaired} GBP/EUR salary bands to their converted values`);

  logger.info('Enrichment complete.');
  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  logger.error('Enrichment failed', { reason: error instanceof Error ? error.message : String(error) });
  process.exit(1);
});
