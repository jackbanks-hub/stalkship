import { Router } from "express";
import multer from "multer";
import { extractKeywords } from "../services/vision";
import { scrapeAds } from "../services/scraper";
import { rankResults } from "../services/ranker";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are accepted"));
    }
  },
});

export const analyzeRouter = Router();

analyzeRouter.post("/analyze", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No image file provided" });
      return;
    }

    const imageBase64 = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;

    console.log("[1/3] Extracting keywords with Gemini 2.5 Flash...");
    const keywords = await extractKeywords(imageBase64, mimeType);
    console.log(`  Keywords: ${keywords.join(", ")}`);

    console.log("[2/3] Scraping Facebook Ads Library via Apify...");
    const scrapedAds = await scrapeAds(keywords);
    console.log(`  Found ${scrapedAds.length} ads`);

    // TEMP: Skip Gemini similarity ranking to inspect raw scraper data.
    // console.log("[3/3] Ranking results by similarity with Gemini...");
    // const ranked = await rankResults(imageBase64, mimeType, scrapedAds);
    // console.log(`  Returning top ${ranked.length} results`);

    console.log(
      "[3/3] Skipping Gemini ranking, returning raw scraper results (unranked)"
    );

    // Frontend expects RankedResult[], so wrap each ScrapedAd accordingly.
    const unrankedResults = scrapedAds.map((ad, index) => ({
      rank: index + 1,
      score: 0,
      ad,
    }));

    res.json({ keywords, results: unrankedResults });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Analysis failed:", message);
    res.status(500).json({ error: message });
  }
});
