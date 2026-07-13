export const MENTOR_TASKS = [
  'portfolio_review',
  'project_description',
  'career_roadmap',
  'interview_prep',
  'resume_enhancement',
  'portfolio_tips',
] as const;

export type MentorTask = (typeof MENTOR_TASKS)[number];

export interface PortfolioReviewPayload {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  scores: {
    professionalism: number;
    presentation: number;
    creativity: number;
    technical: number;
  };
}

export interface ProjectDescriptionPayload {
  description: string;
  storytelling: string;
  keywords: string[];
  hashtags: string[];
  seoSummary: string;
}

export interface RoadmapPhase {
  title: string;
  timeframe: string;
  focus: string;
  courses: string[];
  projectIdeas: string[];
}

export interface CareerRoadmapPayload {
  summary: string;
  recommendedSkills: string[];
  phases: RoadmapPhase[];
  progression: string[];
}

export interface InterviewPrepPayload {
  summary: string;
  questions: { question: string; sampleAnswer: string }[];
  presentationTips: string[];
}

export interface ResumeEnhancementPayload {
  summary: string;
  resumePoints: string[];
  projectDescriptions: string[];
  skillOrder: string[];
  atsKeywords: string[];
}

export interface PortfolioTipsPayload {
  summary: string;
  tips: { title: string; detail: string; priority: 'high' | 'medium' | 'low' }[];
}

/** Payload shape is task-dependent — narrowed by the caller via the `task` discriminant. */
export interface MentorRecommendation {
  id: string;
  task: MentorTask;
  projectId: string | null;
  payload: Record<string, unknown>;
  /** True when served from cache — no AI call was made. */
  cached: boolean;
  createdAt: string;
}

export interface MentorConversation {
  id: string;
  title: string;
  messageCount: number;
  lastMessageAt: string;
  createdAt: string;
}

export interface MentorTurn {
  id: string;
  prompt: string;
  response: string;
  createdAt: string;
}

export interface ChatResult {
  conversation: MentorConversation;
  turn: MentorTurn;
}
