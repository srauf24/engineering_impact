import {
  GitHubPR,
  GitHubReview,
  GitHubFile,
  GitHubReviewComment,
} from "./types";

const GITHUB_API = "https://api.github.com";

function parseLinkHeader(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/<([^>]+)>;\s*rel="next"/);
  return match ? match[1] : null;
}

async function fetchAllPages<T>(url: string, token: string): Promise<T[]> {
  const results: T[] = [];
  let nextUrl: string | null = url;
  let page = 1;

  while (nextUrl) {
    const response = await fetch(nextUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get("X-RateLimit-Remaining");
      const resetHeader = response.headers.get("X-RateLimit-Reset");

      if (remaining === "0" && resetHeader) {
        const resetTime = parseInt(resetHeader, 10) * 1000;
        const waitMs = Math.max(resetTime - Date.now(), 0) + 1000;
        console.log(
          `[rate-limit] Waiting ${Math.ceil(waitMs / 1000)}s until rate limit resets...`
        );
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }
    }

    if (!response.ok) {
      throw new Error(
        `GitHub API error: ${response.status} ${response.statusText} for ${nextUrl}`
      );
    }

    const data = (await response.json()) as T[];
    results.push(...data);
    console.log(`  page ${page}: fetched ${data.length} items (total: ${results.length})`);

    nextUrl = parseLinkHeader(response.headers.get("Link"));
    page++;
  }

  return results;
}

export async function fetchPullRequests(
  repo: string,
  token: string,
  sinceDays: number = 90
): Promise<GitHubPR[]> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - sinceDays);

  const allPRs: GitHubPR[] = [];
  let page = 1;
  let keepGoing = true;

  while (keepGoing) {
    const url = `${GITHUB_API}/repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get("X-RateLimit-Remaining");
      const resetHeader = response.headers.get("X-RateLimit-Reset");

      if (remaining === "0" && resetHeader) {
        const resetTime = parseInt(resetHeader, 10) * 1000;
        const waitMs = Math.max(resetTime - Date.now(), 0) + 1000;
        console.log(
          `[rate-limit] Waiting ${Math.ceil(waitMs / 1000)}s until rate limit resets...`
        );
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }
    }

    if (!response.ok) {
      throw new Error(
        `GitHub API error: ${response.status} ${response.statusText} for ${url}`
      );
    }

    const prs = (await response.json()) as GitHubPR[];

    if (prs.length === 0) {
      keepGoing = false;
      break;
    }

    for (const pr of prs) {
      if (!pr.merged_at) continue;

      const mergedDate = new Date(pr.merged_at);
      if (mergedDate < cutoff) {
        keepGoing = false;
        break;
      }

      allPRs.push(pr);
    }

    console.log(
      `[fetch-prs] page ${page}: ${prs.length} PRs checked, ${allPRs.length} merged PRs collected`
    );
    page++;
  }

  return allPRs;
}

export async function fetchReviews(
  repo: string,
  prNumber: number,
  token: string
): Promise<GitHubReview[]> {
  const url = `${GITHUB_API}/repos/${repo}/pulls/${prNumber}/reviews?per_page=100`;
  return fetchAllPages<GitHubReview>(url, token);
}

export async function fetchFiles(
  repo: string,
  prNumber: number,
  token: string
): Promise<GitHubFile[]> {
  const url = `${GITHUB_API}/repos/${repo}/pulls/${prNumber}/files?per_page=100`;
  return fetchAllPages<GitHubFile>(url, token);
}

export async function fetchReviewComments(
  repo: string,
  prNumber: number,
  token: string
): Promise<GitHubReviewComment[]> {
  const url = `${GITHUB_API}/repos/${repo}/pulls/${prNumber}/comments?per_page=100`;
  return fetchAllPages<GitHubReviewComment>(url, token);
}
