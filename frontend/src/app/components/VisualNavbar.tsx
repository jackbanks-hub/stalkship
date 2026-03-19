"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface VisualNavbarProps {
  dashboardHref?: string;
}

export default function VisualNavbar({ dashboardHref = "/dashboard" }: VisualNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = ["How It Works", "Pricing"];

  return (
    <nav className="vp-navbar">
      <div className="vp-navbar-inner">
        <Link href="/" className="vp-brand">
          <div className="vp-brand-mark">S</div>
          <span className="vp-brand-text">StalkShip</span>
        </Link>

        <div className="vp-nav-desktop">
          <Link href="/" className="vp-nav-link">
            Home
          </Link>
          {navItems.map((item) => (
            <a key={item} href="#" className="vp-nav-link">
              {item}
            </a>
          ))}
          <Link href={dashboardHref} className="vp-nav-dashboard">
            Dashboard
          </Link>
        </div>

        <div className="vp-nav-actions">
          <Link href="/signin" className="vp-signin">
            Sign In
          </Link>
          <Link href={dashboardHref} className="vp-tryfree">
            Try Free
          </Link>
          <button
            type="button"
            className="vp-mobile-toggle"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? "X" : "="}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="vp-mobile-menu">
          <Link
            href="/"
            className="vp-mobile-link"
            onClick={() => setMobileOpen(false)}
          >
            Home
          </Link>
          {navItems.map((item) => (
            <a
              key={item}
              href="#"
              className="vp-mobile-link"
              onClick={() => setMobileOpen(false)}
            >
              {item}
            </a>
          ))}
          <Link
            href={dashboardHref}
            className="vp-mobile-link vp-mobile-dashboard"
            onClick={() => setMobileOpen(false)}
          >
            Dashboard
          </Link>
        </div>
      )}
    </nav>
  );
}
