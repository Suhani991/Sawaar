import { z } from 'zod';
import { SchemaType, type Schema } from '@google/generative-ai';
import type { MentorTask } from '@models/mentor-recommendation.model';

/**
 * One Zod schema + one Gemini response schema per mentor task.
 *
 * The Gemini schema constrains generation (the model *cannot* emit prose or extra
 * fields); the Zod schema re-validates on arrival, because an external model is a
 * trust boundary regardless of how it was constrained. Same two-layer approach as
 * StyleSense / TalentMatch / TrendPulse.
 */
const shortText = z.string().trim().min(1).max(300);
const longText = z.string().trim().min(1).max(2000);

export const portfolioReviewSchema = z.object({
  summary: longText,
  strengths: z.array(shortText).min(1).max(6),
  weaknesses: z.array(shortText).min(1).max(6),
  suggestions: z.array(shortText).min(1).max(6),
  scores: z.object({
    professionalism: z.number().min(0).max(100),
    presentation: z.number().min(0).max(100),
    creativity: z.number().min(0).max(100),
    technical: z.number().min(0).max(100),
  }),
});

export const projectDescriptionSchema = z.object({
  description: longText,
  storytelling: longText,
  keywords: z.array(shortText).min(1).max(12),
  hashtags: z.array(shortText).min(1).max(12),
  seoSummary: longText,
});

export const careerRoadmapSchema = z.object({
  summary: longText,
  recommendedSkills: z.array(shortText).min(1).max(10),
  phases: z
    .array(
      z.object({
        title: shortText,
        timeframe: shortText,
        focus: longText,
        courses: z.array(shortText).max(5).default([]),
        projectIdeas: z.array(shortText).max(5).default([]),
      }),
    )
    .min(1)
    .max(5),
  progression: z.array(shortText).min(1).max(6),
});

export const interviewPrepSchema = z.object({
  summary: longText,
  questions: z
    .array(z.object({ question: shortText, sampleAnswer: longText }))
    .min(1)
    .max(8),
  presentationTips: z.array(shortText).min(1).max(6),
});

export const resumeEnhancementSchema = z.object({
  summary: longText,
  resumePoints: z.array(shortText).min(1).max(8),
  projectDescriptions: z.array(shortText).min(1).max(5),
  skillOrder: z.array(shortText).min(1).max(15),
  atsKeywords: z.array(shortText).min(1).max(15),
});

export const portfolioTipsSchema = z.object({
  summary: longText,
  tips: z
    .array(
      z.object({
        title: shortText,
        detail: longText,
        priority: z.enum(['high', 'medium', 'low']),
      }),
    )
    .min(1)
    .max(8),
});

export const MENTOR_ZOD_SCHEMAS = {
  portfolio_review: portfolioReviewSchema,
  project_description: projectDescriptionSchema,
  career_roadmap: careerRoadmapSchema,
  interview_prep: interviewPrepSchema,
  resume_enhancement: resumeEnhancementSchema,
  portfolio_tips: portfolioTipsSchema,
} as const satisfies Record<MentorTask, z.ZodTypeAny>;

export type MentorPayload<T extends MentorTask> = z.infer<(typeof MENTOR_ZOD_SCHEMAS)[T]>;

// --- Gemini generation schemas (constrain the model's output shape) ---

const str: Schema = { type: SchemaType.STRING };
const strArray: Schema = { type: SchemaType.ARRAY, items: str };
const num: Schema = { type: SchemaType.NUMBER };

export const MENTOR_GEMINI_SCHEMAS: Record<MentorTask, Schema> = {
  portfolio_review: {
    type: SchemaType.OBJECT,
    properties: {
      summary: str,
      strengths: strArray,
      weaknesses: strArray,
      suggestions: strArray,
      scores: {
        type: SchemaType.OBJECT,
        properties: {
          professionalism: num,
          presentation: num,
          creativity: num,
          technical: num,
        },
        required: ['professionalism', 'presentation', 'creativity', 'technical'],
      },
    },
    required: ['summary', 'strengths', 'weaknesses', 'suggestions', 'scores'],
  },
  project_description: {
    type: SchemaType.OBJECT,
    properties: {
      description: str,
      storytelling: str,
      keywords: strArray,
      hashtags: strArray,
      seoSummary: str,
    },
    required: ['description', 'storytelling', 'keywords', 'hashtags', 'seoSummary'],
  },
  career_roadmap: {
    type: SchemaType.OBJECT,
    properties: {
      summary: str,
      recommendedSkills: strArray,
      phases: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.OBJECT,
          properties: {
            title: str,
            timeframe: str,
            focus: str,
            courses: strArray,
            projectIdeas: strArray,
          },
          required: ['title', 'timeframe', 'focus'],
        },
      },
      progression: strArray,
    },
    required: ['summary', 'recommendedSkills', 'phases', 'progression'],
  },
  interview_prep: {
    type: SchemaType.OBJECT,
    properties: {
      summary: str,
      questions: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.OBJECT,
          properties: { question: str, sampleAnswer: str },
          required: ['question', 'sampleAnswer'],
        },
      },
      presentationTips: strArray,
    },
    required: ['summary', 'questions', 'presentationTips'],
  },
  resume_enhancement: {
    type: SchemaType.OBJECT,
    properties: {
      summary: str,
      resumePoints: strArray,
      projectDescriptions: strArray,
      skillOrder: strArray,
      atsKeywords: strArray,
    },
    required: ['summary', 'resumePoints', 'projectDescriptions', 'skillOrder', 'atsKeywords'],
  },
  portfolio_tips: {
    type: SchemaType.OBJECT,
    properties: {
      summary: str,
      tips: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.OBJECT,
          properties: { title: str, detail: str, priority: str },
          required: ['title', 'detail', 'priority'],
        },
      },
    },
    required: ['summary', 'tips'],
  },
};

/** Validates the model's JSON at the trust boundary. */
export function parseMentorResponse<T extends MentorTask>(
  task: T,
  rawText: string,
): MentorPayload<T> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Style Mentor response for "${task}" was not valid JSON`);
  }

  const result = MENTOR_ZOD_SCHEMAS[task].safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Style Mentor response for "${task}" failed schema validation: ${result.error.message}`,
    );
  }
  return result.data as MentorPayload<T>;
}
