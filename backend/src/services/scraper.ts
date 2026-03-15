import { ApifyClient } from "apify-client";
import type { ScrapedAd } from "../types";

const ACTOR_ID = "automly/facebook-ad-library-scraper";
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 5000;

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

export async function scrapeAds(keywords: string[]): Promise<ScrapedAd[]> {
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

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const run = await client.actor(ACTOR_ID).call(
        {
          // As per automly/facebook-ad-library-scraper API:
          // use searchTerms array and residential proxy configuration.
          searchTerms: [primaryKeyword],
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

      const { items } = await client.dataset(run.defaultDatasetId).listItems();

      console.log(
        `[2/3] automly/facebook-ad-library-scraper returned ${items.length} raw items`
      );

      // Limit to first 20 items to avoid heavy ranking load / aborts.
      const limitedItems = (items as Record<string, unknown>[]).slice(0, 20);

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
            (item.ad_creative_link_titles as string[] | undefined)?.[0] ??
            item.adTitle ??
            item.title ??
            item.creative_title ??
            item.headline ??
            "Sponsored";

          const adBody =
            item.adBody ??
            item.body ??
            item.description ??
            item.creative_body ??
            item.primary_text ??
            "";

          const imageUrl =
            // Primary: automly images[0].original_image_url
            (item.images as Array<{ original_image_url?: string }> | undefined)?.[0]
              ?.original_image_url ??
            item.imageUrl ??
            item.image_url ??
            item.snapshot_url ??
            item.ad_snapshot_url ??
            item.image ??
            "";

          // Product / landing page URL
          const productUrl =
            item.link_url ??
            item.adUrl ??
            item.ad_url ??
            item.link ??
            item.cta_url ??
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
            item.pageName ??
            item.page_name ??
            item.page ??
            "";

          const startDate =
            item.startDate ??
            item.start_date ??
            item.first_seen_at ??
            "";

          const pageUrl =
            // Primary: automly page_profile_uri
            (item as Record<string, unknown>).page_profile_uri ??
            (item as Record<string, unknown>).page_profile_url ??
            (item as Record<string, unknown>).page_url ??
            (item as Record<string, unknown>).pageUrl ??
            "";

          const result: ScrapedAd = {
            id: String(id ?? ""),
            adTitle: String(adTitle ?? ""),
            adBody: String(adBody ?? ""),
            imageUrl: String(imageUrl ?? ""),
            adUrl: String(productUrl ?? ""),
            pageName: String(pageName ?? ""),
            startDate: String(startDate ?? ""),
            pageUrl: String(pageUrl ?? ""),
            adLibraryUrl: String(adLibraryUrl ?? ""),
          };

          return result;
        })
        .filter((ad) => ad.imageUrl && ad.imageUrl !== "undefined");

      console.log(
        `[2/3] Mapped ${mapped.length} ads into ScrapedAd objects`
      );
      if (mapped[0]?.adLibraryUrl) {
        console.log(`[2/3] adLibraryUrl sample: ${mapped[0].adLibraryUrl}`);
      }

      return mapped;
    } catch (err) {
      lastError = err;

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
