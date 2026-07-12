/**
 * The structured output StyleSense produces for one image. This is the
 * canonical shape — AIAnalysisRepository's write methods and the Gemini
 * response parser both target it, so the "AI provider" and "what we store"
 * concerns never leak into each other.
 */
export interface AnalysisResultFields {
  garmentType: string;
  style: string;
  colorPalette: string[];
  primaryColor: string;
  secondaryColors: string[];
  fabric: string;
  pattern: string | null;
  fit: string | null;
  sleeveType: string | null;
  neckline: string | null;
  occasion: string | null;
  season: string | null;
  genderCategory: string | null;
  fashionCategory: string | null;
  keywords: string[];
  confidenceScore: number;
  summary: string;
}

export interface VisionAnalysisInput {
  /** Preferred source — reuses the buffer multer already has in memory during an upload/replace. */
  buffer?: Buffer;
  /** Fallback source for manual retries, where the original upload buffer is long gone. */
  url?: string;
  mimeType: string;
}

/**
 * Abstraction over whichever vision model actually does the analysis —
 * mirrors ICloudinaryService/IEmailService. Swapping providers (e.g. to
 * GPT-4o-mini) means writing one new class against this interface, nothing
 * else in the app changes.
 */
export interface IVisionService {
  analyzeFashionImage(input: VisionAnalysisInput): Promise<AnalysisResultFields>;
}
