"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { EngineerImpact } from "@/lib/types";

interface StatTooltipProps {
  rawStats: EngineerImpact["rawStats"];
  dimensions: EngineerImpact["dimensions"];
}

interface StatRowProps {
  label: string;
  value: string | number;
}

function StatRow({ label, value }: StatRowProps) {
  return (
    <div className="flex justify-between text-xs py-0.5">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-700 tabular-nums">{value}</span>
    </div>
  );
}

export function StatTooltip({ rawStats, dimensions }: StatTooltipProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-2">
      <button
        onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
        aria-expanded={expanded}
        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 rounded"
      >
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{expanded ? "Hide details" : "Show details"}</span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-3 border-t border-gray-100 pt-2">
          <div>
            <p className="text-xs font-medium text-blue-600 mb-1">
              Unblocking ({dimensions.unblocking.score})
            </p>
            <StatRow label="Reviews given" value={rawStats.reviewsGiven} />
            <StatRow label="Unique authors reviewed" value={rawStats.uniqueAuthorsReviewed} />
            <StatRow
              label="Avg turnaround"
              value={rawStats.avgReviewTimeHours !== null ? `${rawStats.avgReviewTimeHours} hrs` : "N/A"}
            />
            <StatRow label="Avg comments/review" value={rawStats.avgCommentsPerReview} />
          </div>

          <div>
            <p className="text-xs font-medium text-emerald-600 mb-1">
              Shipping ({dimensions.shipping.score})
            </p>
            <StatRow label="PRs merged" value={rawStats.prsMerged} />
            <StatRow label="First-try approvals" value={rawStats.prsApprovedFirstTry} />
          </div>

          <div>
            <p className="text-xs font-medium text-violet-600 mb-1">
              Quality ({dimensions.quality.score})
            </p>
            <StatRow label="Test contributions" value={rawStats.testContributions} />
          </div>

          <div>
            <p className="text-xs font-medium text-amber-600 mb-1">
              Ownership ({dimensions.ownership.score})
            </p>
            <StatRow
              label="Directories owned"
              value={rawStats.directoriesOwned.length > 0 ? rawStats.directoriesOwned.join(", ") : "None"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
