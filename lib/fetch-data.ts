import * as fs from "fs";
import * as path from "path";
import {
  fetchPullRequests,
  fetchReviews,
  fetchFiles,
  fetchReviewComments,
} from "./github";
import { PRWithDetails, RawGitHubData } from "./types";

const PERIOD_DAYS = 90;

export async function fetchGitHubData(options: {
  token: string;
  repo: string;
  outPath: string;
}): Promise<RawGitHubData> {
  const { token, repo, outPath } = options;

  console.log(`[fetch-github-data] Fetching data from ${repo} (last ${PERIOD_DAYS} days)...`);

  console.log("\n[fetch-github-data] Fetching merged PRs...");
  const prs = await fetchPullRequests(repo, token, PERIOD_DAYS);
  console.log(`[fetch-github-data] Found ${prs.length} merged PRs.\n`);

  const pullRequests: PRWithDetails[] = [];

  for (let i = 0; i < prs.length; i++) {
    const pr = prs[i];
    console.log(
      `[fetch-github-data] PR #${pr.number} (${i + 1}/${prs.length}): ${pr.title}`
    );

    const [files, reviews, reviewComments] = await Promise.all([
      fetchFiles(repo, pr.number, token),
      fetchReviews(repo, pr.number, token),
      fetchReviewComments(repo, pr.number, token),
    ]);

    pullRequests.push({ pr, files, reviews, reviewComments });
  }

  const data: RawGitHubData = {
    metadata: {
      fetchedAt: new Date().toISOString(),
      periodDays: PERIOD_DAYS,
      repository: repo,
      totalPRs: pullRequests.length,
    },
    pullRequests,
  };

  const outDir = path.dirname(outPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
  console.log(`\n[fetch-github-data] Done! Wrote ${pullRequests.length} PRs to ${outPath}`);

  return data;
}
