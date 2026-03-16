export interface ScrapedAd {
  id: string;
  adTitle?: string;
  adBody?: string;
  imageUrl?: string;
  videoUrl?: string | null;
  mediaType: string;
  isCarousel: boolean;
  adUrl?: string;
  pageName?: string;
  startDate?: string;
  pageUrl?: string;
  adLibraryUrl?: string;
}

export interface RankedResult {
  rank: number;
  score: number;
  ad: ScrapedAd;
}

export interface AnalyzeResponse {
  keywords: string[];
  results: RankedResult[];
}
