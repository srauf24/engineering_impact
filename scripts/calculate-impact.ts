import * as fs from "fs";
import * as path from "path";
import { calculateImpact } from "../lib/scoring";
import { RawGitHubData } from "../lib/types";

function main() {
  const dataDir = path.join(__dirname, "..", "data");
  const inputPath = path.join(dataDir, "raw-github-data.json");
  const outputPath = path.join(dataDir, "engineer-impacts.json");

  if (!fs.existsSync(inputPath)) {
    console.error(
      `[calculate-impact] Error: Input file not found: ${inputPath}\n` +
        "Run 'npm run fetch-data' first to generate raw GitHub data."
    );
    process.exit(1);
  }

  console.log(`[calculate-impact] Reading raw data from ${inputPath}...`);
  const rawData: RawGitHubData = JSON.parse(fs.readFileSync(inputPath, "utf8"));

  console.log(`[calculate-impact] Processing ${rawData.metadata.totalPRs} PRs...`);
  const result = calculateImpact(rawData);

  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
  console.log(`[calculate-impact] Wrote ${result.engineers.length} engineers to ${outputPath}`);

  // Log top 5
  console.log("\n[calculate-impact] Top 5 engineers by impact score:");
  result.engineers.slice(0, 5).forEach((eng) => {
    console.log(
      `  #${eng.rank} ${eng.username} — score: ${eng.impactScore} (${eng.highlights.primaryStrength})`
    );
  });
}

main();
