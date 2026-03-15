import { GoogleGenAI } from "@google/genai";

export async function extractKeywords(
  imageBase64: string,
  mimeType: string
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
          "You are an e-commerce ad analyst. Look at this product image and extract 3-5 concise search keywords " +
          "that would find similar Facebook ads. Focus on: product type, category, style, " +
          'and target audience. Return ONLY a JSON array of strings, nothing else. Example: ["wireless earbuds", "bluetooth headphones", "tech accessories"]',
      },
    ],
  });

  const raw = (response.text ?? "").trim();
  const cleaned = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    return [cleaned];
  } catch {
    return cleaned
      .split(",")
      .map((k) => k.trim().replace(/['"[\]]/g, ""))
      .filter(Boolean);
  }
}
