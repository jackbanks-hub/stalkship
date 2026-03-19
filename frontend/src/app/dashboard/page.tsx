"use client";

import { useState, useRef, type FormEvent, type DragEvent } from "react";
import VisualNavbar from "../components/VisualNavbar";

interface ScrapedAd {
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

interface RankedResult {
  rank: number;
  score: number;
  ad: ScrapedAd;
}

interface AnalyzeResponse {
  keywords: string[];
  results: RankedResult[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TESTUSER_ATTEMPT_LIMIT = 5;

function getCookie(name: string): string {
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${name}=`))
      ?.split("=")[1] ?? ""
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M7 13 14 6" />
      <path d="M8 6h6v6" />
      <path d="M14 10v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
    </svg>
  );
}

export default function DashboardPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(f: File) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setData(null);
    setError("");
    setStatus("");
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files[0];
    if (f?.type.startsWith("image/")) handleFile(f);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;

    const currentUser = decodeURIComponent(getCookie("stalkship_user"));
    if (currentUser === "TestUser") {
      const key = "testuser_tool_attempts";
      const used = Number(localStorage.getItem(key) || "0");
      if (used >= TESTUSER_ATTEMPT_LIMIT) {
        setError("TestUser has reached the 5-attempt limit.");
        return;
      }
      localStorage.setItem(key, String(used + 1));
    }

    setLoading(true);
    setError("");
    setData(null);
    setStatus("Analyzing image with GPT-4o...");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          (body as { error?: string }).error || `Server error ${res.status}`
        );
      }

      const json: AnalyzeResponse = await res.json();
      setStatus("");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  const advertisers = data
    ? new Set(
        data.results.map((r) => r.ad.pageName || r.ad.pageUrl || r.ad.id || "unknown")
      ).size
    : 0;
  const videoAds = data
    ? data.results.filter((r) => r.ad.mediaType.toUpperCase().includes("VIDEO")).length
    : 0;
  const carouselAds = data
    ? data.results.filter((r) => r.ad.isCarousel).length
    : 0;

  return (
    <main className="dashboard-shell">
      <VisualNavbar />

      <section className="dashboard-body">
        <form onSubmit={handleSubmit} className="upload-panel">
          <h2>Drop a product image</h2>
          <p className="subtitle">
            Upload or drag an image to discover similar active Facebook ads.
          </p>

          <div
            className={`upload-zone ${dragActive ? "active" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            {preview ? (
              <div className="preview-wrapper">
                <img src={preview} alt="Preview" className="preview" />
                <span className="file-name">{file?.name}</span>
              </div>
            ) : (
              <p className="upload-hint">
                Drag & drop your product image or <strong>click to browse</strong>
              </p>
            )}
          </div>

          <button className="btn" type="submit" disabled={!file || loading}>
            {loading && <span className="spinner" />}
            {loading ? "Analyzing..." : "Analyze Image"}
          </button>

          {status && !error && <p className="status">{status}</p>}
          {error && <p className="status error">{error}</p>}
        </form>

        {loading && (
          <section className="analyzing-panel">
            {preview && <img src={preview} alt="Uploaded product" className="analyzing-thumb" />}
            <h3>Scanning ad library...</h3>
            <p>Finding and mapping matching creatives.</p>
          </section>
        )}

        {data && (
          <section className="results">
            <div className="results-head">
              <div>
                <h2>Results</h2>
                <p>
                  {data.results.length} ads found across {advertisers} advertisers
                </p>
              </div>
            </div>

            <div className="stats-row">
              <div className="stat-card">
                <span>Ads</span>
                <strong>{data.results.length}</strong>
              </div>
              <div className="stat-card">
                <span>Advertisers</span>
                <strong>{advertisers}</strong>
              </div>
              <div className="stat-card">
                <span>Video Ads</span>
                <strong>{videoAds}</strong>
              </div>
              <div className="stat-card">
                <span>Carousels</span>
                <strong>{carouselAds}</strong>
              </div>
            </div>

            <div className="keywords">
              {data.keywords.map((kw, i) => (
                <span key={`${kw}-${i}`} className="keyword">
                  {kw}
                </span>
              ))}
            </div>

            {data.results.length === 0 && (
              <p className="status">No matching ads found for those keywords.</p>
            )}

            <div className="results-grid">
              {data.results.map((r) => (
                <article key={`${r.ad.id}-${r.rank}`} className="card">
                  <div className="card-image-wrapper">
                    <span className="card-rank">{r.rank}</span>
                    {r.ad.imageUrl ? (
                      <img
                        src={r.ad.imageUrl}
                        alt={r.ad.adTitle || "Ad image"}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.onerror = null;
                          target.src = "https://placehold.co/600x400?text=Ad+Preview";
                        }}
                      />
                    ) : (
                      <div className="card-image-placeholder">
                        <span>No Preview Available</span>
                      </div>
                    )}
                  </div>
                  <div className="card-body">
                    <h3>{r.ad.pageName || r.ad.adTitle || "Unknown Page"}</h3>
                    <div className="card-date">
                      {r.ad.startDate ? `Started: ${r.ad.startDate}` : "Date unavailable"}
                    </div>
                    {r.ad.adBody && <p>{r.ad.adBody}</p>}
                    <div className="card-footer">
                      <span className="score-badge">{r.score}/100</span>
                      <div className="card-actions">
                        {r.ad.adLibraryUrl && (
                          <a
                            className="card-btn card-btn-primary"
                            href={r.ad.adLibraryUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLinkIcon />
                            <span>View Ad</span>
                          </a>
                        )}
                        {(r.ad.pageUrl || r.ad.adUrl) && (
                          <a
                            className="card-btn card-btn-secondary"
                            href={r.ad.pageUrl || r.ad.adUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLinkIcon />
                            <span>Visit Page</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
