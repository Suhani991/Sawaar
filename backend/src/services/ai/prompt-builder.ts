/**
 * The instruction text sent alongside the image on every StyleSense call.
 * Kept separate from gemini-vision.service.ts so the prompt can be iterated
 * on (or reused by a future alternate provider) without touching API
 * plumbing.
 */
export function buildFashionAnalysisPrompt(): string {
  return `You are a fashion industry visual analyst. Look at the attached garment/fashion image and extract structured metadata as JSON.

Return your best single judgment for each field, even if uncertain — never leave a field empty. Use short, consistent, lowercase, tag-style values (e.g. "streetwear", "cotton fleece", "oversized"), not full sentences, except for "summary".

Fields:
- garmentType: the specific garment name (e.g. "oversized hoodie", "wrap dress")
- style: the overarching fashion style/aesthetic (e.g. "streetwear", "minimalist", "bohemian")
- colorPalette: 2-5 dominant colors visible in the image
- primaryColor: the single most dominant color
- secondaryColors: other notable colors (empty array if none)
- fabric: best-guess material/fabric (e.g. "cotton fleece", "denim", "silk")
- pattern: dominant visual pattern, or "solid" if none
- fit: silhouette/fit (e.g. "oversized", "slim", "regular")
- sleeveType: sleeve style if applicable, else null
- neckline: neckline style if applicable, else null
- occasion: best-fit occasion (e.g. "casual", "formal", "athletic")
- season: best-fit season (e.g. "winter", "summer", "all-season")
- genderCategory: "menswear", "womenswear", or "unisex"
- fashionCategory: broad category (e.g. "outerwear", "activewear", "eveningwear")
- keywords: 4-8 descriptive tags summarizing the look
- confidenceScore: your confidence in this analysis, as a number from 0 to 100
- summary: one short sentence describing the garment and style

Respond with only the JSON object matching the schema — no markdown, no commentary.`;
}
