import { ApifyClient } from "apify-client";
import type { ScrapedAd } from "../types";

const ACTOR_ID = "automly/facebook-ad-library-scraper";
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 5000;
const DEBUG_PIPELINE = process.env.DEBUG_PIPELINE === "true";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateMetaAdLibraryUrl(keyword: string): string {
  const params = new URLSearchParams({
    active_status: "all",
    ad_type: "all",
    country: "US",
    q: keyword,
    search_type: "keyword_unordered",
  });

  return `https://www.facebook.com/ads/library/?${params.toString()}`;
}

function isMetaRateLimitError(err: unknown): boolean {
  const text = String(err);
  return text.includes("1675004") || /rate limit exceeded/i.test(text);
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstTrimmedString(value: unknown): string {
  return Array.isArray(value) && typeof value[0] === "string"
    ? value[0].trim()
    : "";
}

function toSafeString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function dlog(traceId: string | undefined, message: string, data?: unknown): void {
  if (!DEBUG_PIPELINE || !traceId) return;
  if (data !== undefined) {
    console.log(`[trace:${traceId}] ${message}`, data);
    return;
  }
  console.log(`[trace:${traceId}] ${message}`);
}

export async function scrapeAds(
  keywords: string[],
  traceId?: string
): Promise<ScrapedAd[]> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) {
    throw new Error("Missing APIFY_API_TOKEN in environment");
  }

  const client = new ApifyClient({ token });
  const cleanedKeywords = keywords.map((k) => k.trim()).filter(Boolean);
  if (cleanedKeywords.length === 0) {
    throw new Error("No keyword generated from image analysis");
  }

  // Use the primary keyword for this actor's searchTerms input.
  const primaryKeyword = cleanedKeywords[0];

  console.log(
    `[2/3] Scraper mode: automly/facebook-ad-library-scraper searchTerms=["${primaryKeyword}"]`
  );
  dlog(traceId, "apify actor call input", {
    actorId: ACTOR_ID,
    searchTerms: [primaryKeyword],
    country: "ALL",
    proxyConfiguration: { useApifyProxy: true, apifyProxyGroups: ["RESIDENTIAL"] },
    maxItems: 20,
  });

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const run = await client.actor(ACTOR_ID).call(
        {
          // As per automly/facebook-ad-library-scraper API:
          // use searchTerms array and residential proxy configuration.
          searchTerms: [primaryKeyword],
          country: "ALL",
          proxyConfiguration: {
            useApifyProxy: true,
            apifyProxyGroups: ["RESIDENTIAL"],
          },
          maxItems: 20,
        },
        {
          waitSecs: 120,
          memory: 512,
        }
      );
      dlog(traceId, "apify run complete", {
        runId: run.id,
        status: run.status,
        statusMessage: run.statusMessage ?? "",
        defaultDatasetId: run.defaultDatasetId,
        attempt,
      });

      const { items } = await client.dataset(run.defaultDatasetId).listItems();

      console.log(
        `[2/3] automly/facebook-ad-library-scraper returned ${items.length} raw items`
      );

      const rawItems = items as Record<string, unknown>[];

      // Limit to first 20 items to avoid heavy ranking load / aborts.
      const limitedItems = rawItems.slice(0, 20);

      const mapped = limitedItems
        .map((raw) => {
          const item = raw as Record<string, unknown>;

          const id =
            item.id ??
            item.ad_archive_id ??
            item.ad_id ??
            item.adArchiveID ??
            "";

          const adTitle =
            // Primary: automly actor creative titles
            firstTrimmedString(item.ad_creative_link_titles) ||
            asTrimmedString(item.adTitle) ||
            asTrimmedString(item.title) ||
            asTrimmedString(item.creative_title) ||
            asTrimmedString(item.headline) ||
            "Sponsored";

          const adBody =
            asTrimmedString(item.adBody) ||
            asTrimmedString(item.body) ||
            asTrimmedString(item.description) ||
            asTrimmedString(item.creative_body) ||
            asTrimmedString(item.primary_text) ||
            "";

          const videos = Array.isArray(item.videos)
            ? (item.videos as Array<Record<string, unknown>>)
            : [];
          const firstVideo = videos[0] ?? {};
          const images = Array.isArray(item.images) ? item.images : [];

          const imageUrl =
            asTrimmedString(firstVideo.video_preview_image_url) ||
            firstTrimmedString(images) ||
            asTrimmedString(item.ad_snapshot_url) ||
            "";
          const videoUrl =
            asTrimmedString(firstVideo.video_hd_url) ||
            asTrimmedString(firstVideo.video_sd_url) ||
            null;
          const mediaType =
            asTrimmedString(item.media_type) || (videos.length ? "VIDEO" : "IMAGE");
          const isCarousel = images.length > 1;

          // Product / landing page URL
          const productUrl =
            asTrimmedString(item.link_url) ||
            asTrimmedString(item.adUrl) ||
            asTrimmedString(item.ad_url) ||
            asTrimmedString(item.link) ||
            asTrimmedString(item.cta_url) ||
            "";

          const adArchiveId =
            item.ad_archive_id ??
            item.ad_id ??
            item.id ??
            item.adArchiveID ??
            "";

          // Always construct public Ad Library URL from archive/ad id.
          const adLibraryUrl = adArchiveId
            ? `https://www.facebook.com/ads/library/?id=${String(adArchiveId)}`
            : "";

          const pageName =
            asTrimmedString(item.pageName) ||
            asTrimmedString(item.page_name) ||
            asTrimmedString(item.page) ||
            "";

          const startDate =
            asTrimmedString(item.startDate) ||
            asTrimmedString(item.start_date) ||
            asTrimmedString(item.first_seen_at) ||
            "";

          const pageUrl =
            // Primary: automly page_profile_uri
            asTrimmedString((item as Record<string, unknown>).page_profile_uri) ||
            asTrimmedString((item as Record<string, unknown>).page_profile_url) ||
            asTrimmedString((item as Record<string, unknown>).page_url) ||
            asTrimmedString((item as Record<string, unknown>).pageUrl) ||
            "";

          const result: ScrapedAd = {
            id: toSafeString(id),
            adTitle: toSafeString(adTitle),
            adBody: toSafeString(adBody),
            imageUrl: toSafeString(imageUrl),
            videoUrl,
            mediaType: toSafeString(mediaType),
            isCarousel,
            adUrl: toSafeString(productUrl),
            pageName: toSafeString(pageName),
            startDate: toSafeString(startDate),
            pageUrl: toSafeString(pageUrl),
            adLibraryUrl: toSafeString(adLibraryUrl),
          };

          return result;
        })
        .filter((ad) => ad.imageUrl && ad.imageUrl !== "undefined");

      console.log(
        `[2/3] Mapped ${mapped.length} ads into ScrapedAd objects`
      );
      dlog(traceId, "mapping complete", {
        mappedCount: mapped.length,
        rawCount: items.length,
      });
      mapped.slice(0, 5).forEach((ad, idx) => {
        console.log(
          `[2/3] media map sample ${idx + 1}: ad_archive_id=${ad.id} mediaType=${ad.mediaType} isCarousel=${ad.isCarousel} imageUrl=${ad.imageUrl} videoUrl=${ad.videoUrl ?? "null"}`
        );
      });
      if (mapped[0]?.adLibraryUrl) {
        console.log(`[2/3] adLibraryUrl sample: ${mapped[0].adLibraryUrl}`);
      }

      return mapped;
    } catch (err) {
      lastError = err;
      dlog(traceId, "apify run failed", {
        attempt,
        error: String(err),
        isRateLimit: isMetaRateLimitError(err),
      });

      if (!isMetaRateLimitError(err) || attempt === MAX_RETRIES) {
        break;
      }

      const waitMs = BASE_BACKOFF_MS * attempt;
      console.warn(
        `[2/3] Meta rate limit (1675004) on attempt ${attempt}/${MAX_RETRIES}. Retrying in ${waitMs / 1000}s...`
      );
      await sleep(waitMs);
    }
  }

  throw new Error(
    `Apify scraping failed after ${MAX_RETRIES} attempts: ${String(lastError)}`
  );
}
