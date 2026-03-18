# Engineering Impact Dashboard

## What is PostHog?

PostHog is an open-source product analytics platform. With a large engineering team and a fast-moving codebase (`posthog/posthog`), understanding who is making the most impact — beyond raw lines of code — is essential for engineering leadership.

## How Impact is Defined

Impact is measured across **five dimensions**, each weighted to reflect its importance to team velocity and health:

| Dimension | Weight | What it captures |
|-----------|--------|-----------------|
| **Unblocking Others** | 30% | Code review speed, breadth, and depth — the single most leveraged activity an engineer can do |
| **Shipping Reliably** | 25% | PRs merged, cycle time, first-try approval rate — consistent delivery of working code |
| **Quality Contribution** | 20% | Test coverage changes, review rigor, documentation — raising the bar for the whole team |
| **Ownership & Reach** | 15% | Directories touched, concentration in key areas — stewardship of significant parts of the codebase |
| **Collaboration** | 10% | Unique collaborators, cross-directory participation — working across team boundaries |

## Methodology

### Data Collection

- All merged pull requests from the last 90 days are fetched via the GitHub REST API
- For each PR: files changed, reviews received, and inline review comments are collected
- Data is aggregated per engineer across both author and reviewer roles

### Scoring

1. **Aggregate** raw GitHub data into per-engineer statistics (PRs merged, reviews given, directories touched, etc.)
2. **Normalize** each metric using percentile-based scoring: the 90th percentile engineer scores 90, the 50th scores 50, etc. This prevents outliers from distorting results
3. **Weight** sub-metrics within each dimension (e.g., Unblocking = 35% reviews given + 25% unique authors + 25% turnaround speed + 15% review depth)
4. **Combine** the five dimension scores using the weights above into a single 0–100 impact score
5. **Rank** engineers by total impact score

### Highlights

Each engineer receives a human-readable label based on their strongest dimension:
- **Prolific Reviewer** — highest in Unblocking
- **Shipping Machine** — highest in Shipping
- **Quality Guardian** — highest in Quality
- **Codebase Steward** — highest in Ownership
- **Team Connector** — highest in Collaboration

## Limitations

- **Only measures GitHub activity.** Contributions like mentoring, architecture discussions, incident response, and design work are invisible to this system.
- **Recency bias.** Only the last 90 days are analyzed — a long-tenured engineer who recently took vacation may appear less impactful.
- **Quantity vs. quality.** While review depth is measured (comments per review), the semantic quality of reviews is not evaluated.
- **Merged PRs only.** Draft PRs, spikes, and exploratory work that gets abandoned are not captured.
- **Single repository.** Engineers contributing to multiple repos will only show activity in the analyzed repo.
- **No team/squad context.** An engineer on a smaller team may have fewer collaboration opportunities, which affects their collaboration score.

## Tech Stack

- **Next.js 14** — App Router with static site generation (SSG)
- **TypeScript** — strict mode throughout
- **Tailwind CSS** — utility-first styling
- **Lucide React** — icon library
- **Vitest + React Testing Library** — unit and component tests
- **Deployed on Vercel**

## Running Locally

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local
# Edit .env.local and add your GitHub personal access token

# Fetch data and start dev server
npm run prepare-data
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the dashboard.

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Fetch data, calculate scores, and build for production |
| `npm run fetch-data` | Fetch GitHub PR and review data (requires `GITHUB_TOKEN`) |
| `npm run calculate-impact` | Calculate engineer impact scores from raw data |
| `npm run prepare-data` | Run both data scripts in sequence |
| `npm test` | Run test suite |
| `npm run lint` | Run ESLint |
