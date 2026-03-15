# StalkShip — E-Commerce Ad Research Tool

Upload a product image and discover similar Facebook ads using GPT-4o vision analysis and the Facebook Ads Library.

## Architecture

| Component | Stack | Deployment |
|-----------|-------|------------|
| Frontend  | Next.js 14, React 18, TypeScript | Vercel |
| Backend   | Express, Multer, OpenAI SDK, Apify Client | Railway |

## Pipeline

1. **Image Upload** — User uploads a product image via the frontend
2. **Keyword Extraction** — GPT-4o Vision analyzes the image and returns 3-5 search keywords
3. **Ad Scraping** — Apify's Facebook Ads Library scraper runs with those keywords
4. **Ranking** — GPT-4o compares scraped ads against the original image and ranks the top 3
5. **Results** — Ranked ads with images, copy, and links are returned to the frontend

## Setup

### Prerequisites

- Node.js 18+
- OpenAI API key (with GPT-4o access)
- Apify API token

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your API keys
npm install
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
# Edit .env.local if backend is not on localhost:4000
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Deployment

### Railway (Backend)

- Root directory: `backend`
- Build: `npm run build`
- Start: `npm start`
- Environment variables: `PORT`, `OPENAI_API_KEY`, `APIFY_API_TOKEN`, `FRONTEND_URL`

### Vercel (Frontend)

- Root directory: `frontend`
- Framework: Next.js (auto-detected)
- Environment variable: `NEXT_PUBLIC_API_URL=https://your-railway-domain.up.railway.app`
