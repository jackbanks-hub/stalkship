export interface ScrapedAd {
  id: string;
  adTitle?: string;
  adBody?: string;
  imageUrl?: string;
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
