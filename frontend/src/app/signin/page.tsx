"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import VisualNavbar from "../components/VisualNavbar";

export default function SignInPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/dashboard");
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(params.get("next") || "/dashboard");
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError((body as { error?: string }).error || "Sign in failed");
      setLoading(false);
      return;
    }

    router.push(nextPath);
  }

  return (
    <main className="dashboard-shell">
      <VisualNavbar />
      <section className="dashboard-body">
        <div className="upload-panel" style={{ maxWidth: 420, margin: "0 auto" }}>
          <h2>Sign In</h2>
          <p className="subtitle">Use username or email</p>
          <form onSubmit={onSubmit}>
            <div style={{ display: "grid", gap: 10 }}>
              <input
                className="signin-input"
                placeholder="Username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
              />
              <input
                className="signin-input"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button className="btn" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </div>
          </form>
          {error && <p className="status error">{error}</p>}
        </div>
      </section>
    </main>
  );
}
