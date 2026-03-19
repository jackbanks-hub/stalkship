import Link from "next/link";
import VisualNavbar from "./components/VisualNavbar";

export default function Home() {
  const howItWorks = [
    {
      step: "01",
      title: "Drop Your Product Image",
      description:
        "Drag and drop any product photo. Our pipeline identifies and converts it into high-intent search keywords.",
    },
    {
      step: "02",
      title: "Discover Every Advertiser",
      description:
        "Find active competitors running ads on that exact product across current Facebook Ad Library inventory.",
    },
    {
      step: "03",
      title: "Analyze Ad Performance",
      description:
        "Inspect creatives, pages, links, and media formats to understand how winning advertisers position products.",
    },
    {
      step: "04",
      title: "Find Winning Products",
      description:
        "Use ad volume and creative overlap to validate whether a product is scaling, testing, or fading out.",
    },
  ];

  const liveCards = [
    {
      name: "Competitor A",
      image: "/competitor-ad-1.jpg",
      score: "99/100",
      spend: "$123,456",
      status: "Scaling",
    },
    {
      name: "Competitor B",
      image: "/competitor-ad-2.jpg",
      score: "87/100",
      spend: "$89,200",
      status: "Scaling",
    },
    {
      name: "Competitor C",
      image: "/competitor-ad-3.jpg",
      score: "72/100",
      spend: "$34,780",
      status: "Testing",
    },
  ];

  const footerCols = [
    { title: "Product", links: ["Image Search", "Ad Library", "Trending Products", "Pricing"] },
    { title: "Company", links: ["About", "Blog", "Affiliate Program", "Press"] },
    { title: "Resources", links: ["Help Center", "API Docs", "Chrome Extension", "Status"] },
  ];

  return (
    <main className="landing-shell">
      <VisualNavbar />

      <section className="hero">
        <div className="hero-grid-overlay" />
        <div className="hero-fade" />
        <div className="landing-container hero-inner">
          <div>
            <div className="hero-chip">AI-Powered Ad Intelligence</div>
            <h1>
              Drop an image. <span className="hero-blue">See every ad.</span>
            </h1>
            <p className="hero-copy">
              Drag and drop any product image to discover advertisers, creatives, and pages
              running active campaigns on the same product.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard" className="hero-btn hero-btn-primary">
                Start Spying Free
              </Link>
              <a href="#" className="hero-btn hero-btn-secondary">
                Watch Demo
              </a>
            </div>
            <div className="hero-stats">
              <div>
                <strong>50M+</strong>
                <span>Ads tracked</span>
              </div>
              <div>
                <strong>180+</strong>
                <span>Countries</span>
              </div>
              <div>
                <strong>8.4K</strong>
                <span>Active sellers</span>
              </div>
            </div>
          </div>
          <div className="hero-panel">
            <div className="hero-panel-glow" />
            <div className="hero-panel-card">
              <div className="hero-panel-head">Live Dashboard Preview</div>
              <ul>
                <li>Image upload + OCR-first keyword extraction</li>
                <li>Cross-region ad scraping with country=ALL</li>
                <li>Direct links to ad library and advertiser pages</li>
              </ul>
              <Link href="/dashboard" className="hero-panel-cta">
                Open Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <p>How It Works</p>
            <h2>From product image to full ad intelligence in seconds</h2>
          </div>
          <div className="how-grid">
            {howItWorks.map((item) => (
              <article key={item.step} className="how-card">
                <div className="how-card-top">
                  <span className="how-icon">+</span>
                  <span className="how-step">{item.step}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-section-muted">
        <div className="landing-container">
          <div className="landing-section-head">
            <p>Live Ad Feed</p>
            <h2>See what competitors are running right now.</h2>
          </div>
          <div className="live-grid">
            {liveCards.map((card) => (
              <article key={card.name} className="live-card">
                <img
                  className="live-card-banner"
                  src={card.image}
                  alt={`${card.name} ad creative`}
                />
                <div className="live-card-body">
                  <div className="live-card-top">
                    <h3>{card.name}</h3>
                    <span>{card.status}</span>
                  </div>
                  <div className="live-card-row">
                    <strong>{card.score}</strong>
                    <strong>{card.spend}</strong>
                  </div>
                  <div className="live-card-row live-muted">
                    <span>Similarity Score</span>
                    <span>Est. Ad Spend</span>
                  </div>
                  <div className="live-card-actions">
                    <button>View Ad</button>
                    <button>Visit Store</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-container">
          <div className="cta-card">
            <h2>Stop guessing. Start spying.</h2>
            <p>
              Join thousands of operators using StalkShip to validate products and monitor
              real ad activity faster.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard" className="hero-btn hero-btn-primary">
                Start Free - No Card Required
              </Link>
              <a href="#" className="hero-btn hero-btn-secondary">
                See Pricing
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="footer-grid">
            <div>
              <div className="vp-brand">
                <div className="vp-brand-mark">S</div>
                <span className="vp-brand-text">StalkShip</span>
              </div>
              <p className="footer-note">
                The ad intelligence platform for dropshippers and ecom brands.
              </p>
            </div>
            {footerCols.map((col) => (
              <div key={col.title}>
                <p className="footer-title">{col.title}</p>
                <ul className="footer-links">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a href="#">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="footer-bottom">
            <p>© 2026 StalkShip. All rights reserved.</p>
            <div>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
              <a href="#">Cookies</a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
