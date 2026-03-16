import { Router } from "express";
import multer from "multer";
import { extractKeywords } from "../services/vision";
import { scrapeAds } from "../services/scraper";
import { rankResults } from "../services/ranker";

const DEBUG_PIPELINE = process.env.DEBUG_PIPELINE === "true";

function createTraceId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function dlog(traceId: string, message: string, data?: unknown): void {
  if (!DEBUG_PIPELINE) return;
  if (data !== undefined) {
    console.log(`[trace:${traceId}] ${message}`, data);
    return;
  }
  console.log(`[trace:${traceId}] ${message}`);
}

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
  const traceId = createTraceId();
  const requestStarted = Date.now();

  try {
    dlog(traceId, "request received");

    if (!req.file) {
      dlog(traceId, "request rejected: no image file");
      res.status(400).json({ error: "No image file provided" });
      return;
    }

    const imageBase64 = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;
    dlog(traceId, "input file", {
      mimeType,
      sizeBytes: req.file.size,
      originalName: req.file.originalname,
    });

    console.log("[1/3] Extracting keywords with Gemini 2.5 Flash...");
    const step1Started = Date.now();
    const keywords = await extractKeywords(imageBase64, mimeType, traceId);
    console.log(`  Keywords: ${keywords.join(", ")}`);
    dlog(traceId, "step1 complete", {
      keywordsCount: keywords.length,
      elapsedMs: Date.now() - step1Started,
    });

    console.log("[2/3] Scraping Facebook Ads Library via Apify...");
    const step2Started = Date.now();
    const scrapedAds = await scrapeAds(keywords, traceId);
    console.log(`  Found ${scrapedAds.length} ads`);
    dlog(traceId, "step2 complete", {
      scrapedAdsCount: scrapedAds.length,
      elapsedMs: Date.now() - step2Started,
    });

    // TEMP: Skip Gemini similarity ranking to inspect raw scraper data.
    // console.log("[3/3] Ranking results by similarity with Gemini...");
    // const step3Started = Date.now();
    // const ranked = await rankResults(imageBase64, mimeType, scrapedAds);
    // console.log(`  Returning top ${ranked.length} results`);
    // dlog(traceId, "step3 complete", {
    //   rankedCount: ranked.length,
    //   elapsedMs: Date.now() - step3Started,
    // });

    console.log(
      "[3/3] Skipping Gemini ranking, returning raw scraper results (unranked)"
    );
    dlog(traceId, "step3 skipped (ranking disabled)");

    // Frontend expects RankedResult[], so wrap each ScrapedAd accordingly.
    const unrankedResults = scrapedAds.map((ad, index) => ({
      rank: index + 1,
      score: 0,
      ad,
    }));

    dlog(traceId, "request success", {
      resultCount: unrankedResults.length,
      totalElapsedMs: Date.now() - requestStarted,
    });
    res.json({ keywords, results: unrankedResults });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    dlog(traceId, "request failed", {
      error: message,
      totalElapsedMs: Date.now() - requestStarted,
    });
    console.error("Analysis failed:", message);
    res.status(500).json({ error: message });
  }
});
