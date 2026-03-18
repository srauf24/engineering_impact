# Engineering Impact Dashboard

Visualize and measure engineering impact across a GitHub repository. Analyzes pull requests, code reviews, and collaboration patterns to produce per-engineer impact scores across five dimensions: unblocking, shipping, quality, ownership, and collaboration.

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Recharts** (charting)
- **Lucide React** (icons)

## Getting Started

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Edit .env.local with your GitHub token
# Then start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the dashboard.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Fetch data, calculate scores, and build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run fetch-data` | Fetch GitHub PR and review data |
| `npm run calculate-impact` | Calculate engineer impact scores |
| `npm run prepare-data` | Run both data scripts in sequence |
