"use client";

import { useState, useRef, type FormEvent, type DragEvent } from "react";

interface ScrapedAd {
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

export default function Home() {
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

  return (
    <main className="container">
      <h1>StalkShip</h1>
      <p className="subtitle">
        Upload a product image to discover similar Facebook ads.
      </p>

      <form onSubmit={handleSubmit}>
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
              Drop an image here, or <strong>click to browse</strong>
            </p>
          )}
        </div>

        <button className="btn" type="submit" disabled={!file || loading}>
          {loading && <span className="spinner" />}
          {loading ? "Analyzing..." : "Analyze Image"}
        </button>
      </form>

      {status && !error && <p className="status">{status}</p>}
      {error && <p className="status error">{error}</p>}

      {data && (
        <div className="results">
          <h2>Extracted Keywords</h2>
          <div className="keywords">
            {data.keywords.map((kw, i) => (
              <span key={`${kw}-${i}`} className="keyword">
                {kw}
              </span>
            ))}
          </div>

          <h2>Top Matching Ads</h2>
          {data.results.length === 0 && (
            <p className="status">No matching ads found for those keywords.</p>
          )}
          {data.results.map((r) => (
            <div key={`${r.ad.id}-${r.rank}`} className="card">
              <div className="card-image-wrapper">
                <span className="card-rank">{r.rank}</span>
                {r.ad.imageUrl && (
                  <img src={r.ad.imageUrl} alt={r.ad.adTitle || "Ad image"} />
                )}
              </div>
              <div className="card-body">
                <h3>{r.ad.pageName || r.ad.adTitle || "Unknown Page"}</h3>
                {r.ad.adBody && <p>{r.ad.adBody}</p>}
                <div className="card-meta">
                  <span className="score-badge">{r.score}/100</span>
                  {r.ad.startDate && <span>Started: {r.ad.startDate}</span>}
                  {r.ad.adLibraryUrl && (
                    <a
                      href={r.ad.adLibraryUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View Ad
                    </a>
                  )}
                  {r.ad.adUrl && (
                    <a href={r.ad.adUrl} target="_blank" rel="noreferrer">
                      View Product
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
