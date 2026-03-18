import { EngineerImpact } from "@/lib/types";
import { ScoreTooltip } from "./ScoreTooltip";

interface ImpactBreakdownProps {
  dimensions: EngineerImpact["dimensions"];
  rawStats?: EngineerImpact["rawStats"];
}

const DIMENSION_CONFIG = [
  { key: "unblocking" as const, label: "Unblocking", weight: "30%", color: "bg-blue-500" },
  { key: "shipping" as const, label: "Shipping", weight: "25%", color: "bg-emerald-500" },
  { key: "quality" as const, label: "Quality", weight: "20%", color: "bg-violet-500" },
  { key: "ownership" as const, label: "Ownership", weight: "15%", color: "bg-amber-500" },
  { key: "collaboration" as const, label: "Collaboration", weight: "10%", color: "bg-rose-500" },
] as const;

function getTooltipDetails(
  key: (typeof DIMENSION_CONFIG)[number]["key"],
  rawStats: EngineerImpact["rawStats"]
): string[] {
  switch (key) {
    case "unblocking":
      return [
        `${rawStats.reviewsGiven} reviews given`,
        `${rawStats.uniqueAuthorsReviewed} unique authors`,
        `${rawStats.avgReviewTimeHours !== null ? `${rawStats.avgReviewTimeHours}h avg turnaround` : "No review time data"}`,
        `${rawStats.avgCommentsPerReview} avg comments/review`,
      ];
    case "shipping":
      return [
        `${rawStats.prsMerged} PRs merged`,
        `${rawStats.prsApprovedFirstTry} first-try approvals`,
      ];
    case "quality":
      return [
        `${rawStats.testContributions} test contributions`,
      ];
    case "ownership":
      return [
        `${rawStats.directoriesOwned.length} directories owned`,
        ...(rawStats.directoriesOwned.length > 0
          ? [rawStats.directoriesOwned.slice(0, 3).join(", ")]
          : []),
      ];
    case "collaboration":
      return [
        `${rawStats.uniqueAuthorsReviewed} unique collaborators`,
      ];
  }
}

export function ImpactBreakdown({ dimensions, rawStats }: ImpactBreakdownProps) {
  return (
    <div className="space-y-2" role="list" aria-label="Impact dimension scores">
      {DIMENSION_CONFIG.map(({ key, label, weight, color }) => {
        const { score } = dimensions[key];
        return (
          <div key={key} className="flex items-center gap-2" role="listitem">
            <span className="w-28 text-xs text-gray-600 shrink-0 flex justify-between">
              <span>{label}</span>
              <span className="text-gray-400">{weight}</span>
            </span>
            <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${color} transition-all duration-300`}
                style={{ width: `${score}%` }}
                role="meter"
                aria-label={`${label} score`}
                aria-valuenow={score}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <span className="w-8 text-xs font-medium text-gray-700 text-right tabular-nums">
              {score}
            </span>
            {rawStats && (
              <ScoreTooltip
                label={label}
                details={getTooltipDetails(key, rawStats)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
