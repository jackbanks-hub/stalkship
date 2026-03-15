import { GoogleGenAI } from "@google/genai";
import type { ScrapedAd, RankedResult } from "../types";

export async function rankResults(
  inputImageBase64: string,
  inputMimeType: string,
  ads: ScrapedAd[]
): Promise<RankedResult[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: "v1",
  });

  if (ads.length === 0) return [];

  const candidates = ads.slice(0, 10);

  const adDescriptions = candidates
    .map(
      (ad, i) =>
        `[${i}] Page: "${ad.pageName}" | Title: "${ad.adTitle}" | Body: "${ad.adBody?.slice(0, 120)}..." | Image: ${ad.imageUrl}`
    )
    .join("\n");

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          data: inputImageBase64,
          mimeType: inputMimeType,
        },
      },
      {
        text:
          "You are an ad similarity analyst. The image above is a reference product image. " +
          "Below is a list of Facebook ad candidates. Rank the TOP 3 most similar ads based on " +
          "visual similarity, product type, and target audience overlap. " +
          "Return ONLY a JSON array of objects with " +
          '"index" (0-based from the candidate list) and "score" (0-100), sorted by score descending. ' +
          'Example: [{"index": 2, "score": 95}, {"index": 0, "score": 78}, {"index": 5, "score": 62}]\n\n' +
          `Ad candidates:\n\n${adDescriptions}\n\nRank the top 3 most similar.`,
      },
    ],
  });

  const raw = (response.text ?? "").trim();
  const cleaned = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();

  try {
    const rankings: { index: number; score: number }[] = JSON.parse(cleaned);

    return rankings
      .filter((r) => r.index >= 0 && r.index < candidates.length)
      .slice(0, 3)
      .map((r, rank) => ({
        rank: rank + 1,
        score: r.score,
        ad: candidates[r.index],
      }));
  } catch {
    return candidates.slice(0, 3).map((ad, i) => ({
      rank: i + 1,
      score: 0,
      ad,
    }));
  }
}
