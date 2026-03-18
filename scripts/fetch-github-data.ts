import * as path from "path";
import { fetchGitHubData } from "../lib/fetch-data";

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error(
      "[fetch-github-data] Error: GITHUB_TOKEN environment variable is required.\n" +
        "Create a token at https://github.com/settings/tokens with public_repo scope."
    );
    process.exit(1);
  }

  const repo = process.env.GITHUB_REPO || "posthog/posthog";
  const outPath = path.join(__dirname, "..", "data", "raw-github-data.json");

  await fetchGitHubData({ token, repo, outPath });
}

main().catch((err) => {
  console.error("[fetch-github-data] Fatal error:", err);
  process.exit(1);
});
