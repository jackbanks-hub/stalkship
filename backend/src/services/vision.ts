import { GoogleGenAI } from "@google/genai";

const DEBUG_PIPELINE = process.env.DEBUG_PIPELINE === "true";

function dlog(traceId: string | undefined, message: string, data?: unknown): void {
  if (!DEBUG_PIPELINE || !traceId) return;
  if (data !== undefined) {
    console.log(`[trace:${traceId}] ${message}`, data);
    return;
  }
  console.log(`[trace:${traceId}] ${message}`);
}

export async function extractKeywords(
  imageBase64: string,
  mimeType: string,
  traceId?: string
): Promise<string[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: "v1",
  });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      },
      {
        text:
          "You are an e-commerce ad analyst. Step 1: read all visible text on the product label (OCR-style), " +
          "including brand, product name, and key claims. Step 2: prioritize search keywords derived from " +
          "that visible text first. Step 3: add broader category keywords only after text-derived ones. " +
          "Return 3-5 concise keywords total, ordered from most specific to broadest. " +
          "Prefer lowercase phrases, avoid duplicates, and remove punctuation noise. " +
          'If label text is unclear, fall back to visual product/category cues. Return ONLY a JSON array of strings, nothing else. Example: ["neocell collagen bio-peptides", "collagen bio-peptides protein", "grassfed collagen protein", "collagen peptide supplement", "unflavored collagen powder"]',
      },
    ],
  });

  const raw = (response.text ?? "").trim();
  const cleaned = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
  dlog(traceId, "gemini raw response preview", {
    rawPreview: raw.slice(0, 500),
    rawLength: raw.length,
  });

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      dlog(traceId, "gemini parse path", { parser: "json-array" });
      return parsed;
    }
    dlog(traceId, "gemini parse path", { parser: "json-non-array" });
    return [cleaned];
  } catch {
    dlog(traceId, "gemini parse path", { parser: "csv-fallback" });
    return cleaned
      .split(",")
      .map((k) => k.trim().replace(/['"[\]]/g, ""))
      .filter(Boolean);
  }
}
