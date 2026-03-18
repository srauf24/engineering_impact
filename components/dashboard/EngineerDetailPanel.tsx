import type { EngineerImpact } from "@/lib/types";
import { ImpactBreakdown } from "./ImpactBreakdown";

interface EngineerDetailPanelProps {
  engineer: EngineerImpact | null;
}

interface StatRowProps {
  label: string;
  value: string | number;
}

function StatRow({ label, value }: StatRowProps) {
  return (
    <div className="flex justify-between text-sm py-1">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 tabular-nums">{value}</span>
    </div>
  );
}

export function EngineerDetailPanel({ engineer }: EngineerDetailPanelProps) {
  if (!engineer) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-400">
        Click a card to see full breakdown
      </div>
    );
  }

  const { username, impactScore, dimensions, highlights, rawStats } = engineer;

  return (
    <div
      className="rounded-xl border border-gray-200 bg-white shadow-sm p-6"
      aria-label={`Detailed breakdown for ${username}`}
    >
      {/* Header */}
      <div className="flex items-baseline gap-3 mb-5">
        <h3 className="text-lg font-semibold text-gray-900">@{username}</h3>
        <span className="text-2xl font-bold text-gray-900 tabular-nums">
          {impactScore}
        </span>
        <span className="text-sm text-gray-400">/ 100</span>
        <span className="ml-auto text-sm px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">
          {highlights.primaryStrength}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Impact breakdown */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Dimension Scores
          </h4>
          <ImpactBreakdown dimensions={dimensions} rawStats={rawStats} />
        </div>

        {/* Right: Raw stats */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Raw Statistics
          </h4>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-blue-600 mb-1">Unblocking</p>
              <StatRow label="Reviews given" value={rawStats.reviewsGiven} />
              <StatRow label="Unique authors reviewed" value={rawStats.uniqueAuthorsReviewed} />
              <StatRow
                label="Avg turnaround"
                value={rawStats.avgReviewTimeHours !== null ? `${rawStats.avgReviewTimeHours} hrs` : "N/A"}
              />
              <StatRow label="Avg comments/review" value={rawStats.avgCommentsPerReview} />
            </div>

            <div>
              <p className="text-xs font-medium text-emerald-600 mb-1">Shipping</p>
              <StatRow label="PRs merged" value={rawStats.prsMerged} />
              <StatRow label="First-try approvals" value={rawStats.prsApprovedFirstTry} />
            </div>

            <div>
              <p className="text-xs font-medium text-violet-600 mb-1">Quality</p>
              <StatRow label="Test contributions" value={rawStats.testContributions} />
            </div>

            <div>
              <p className="text-xs font-medium text-amber-600 mb-1">Ownership</p>
              <StatRow
                label="Directories owned"
                value={rawStats.directoriesOwned.length > 0 ? rawStats.directoriesOwned.join(", ") : "None"}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Highlights */}
      {highlights.notableStats.length > 0 && (
        <div className="mt-5 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Highlights</h4>
          <ul className="flex flex-wrap gap-2">
            {highlights.notableStats.map((stat, i) => (
              <li
                key={i}
                className="text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-600"
              >
                {stat}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
