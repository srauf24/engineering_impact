"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

interface MethodologyFooterProps {
  methodologyVersion: string;
}

const DIMENSIONS = [
  { name: "Unblocking Others", weight: "30%", description: "Reviews given, unique authors reviewed, review turnaround time, review depth" },
  { name: "Shipping Reliably", weight: "25%", description: "PRs merged, PR cycle time, first-try approval rate" },
  { name: "Quality Contribution", weight: "20%", description: "Test file changes, review rigor, documentation contributions" },
  { name: "Ownership & Reach", weight: "15%", description: "Directories touched, concentration in key areas, code scope" },
  { name: "Collaboration", weight: "10%", description: "Unique collaborators, cross-directory participation" },
] as const;

export function MethodologyFooter({ methodologyVersion }: MethodologyFooterProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <footer className="w-full max-w-7xl mx-auto px-4 py-3 mt-4 border-t border-gray-200">
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 rounded"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
        <span>How is impact calculated?</span>
        {expanded ? (
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 text-sm text-gray-600">
          <p>
            Impact scores are computed from GitHub activity data using percentile-based
            normalization. Each engineer is scored relative to the cohort: the 90th
            percentile maps to a score of 90, the 50th to 50, and so on. This prevents
            outliers from skewing the results.
          </p>

          <div>
            <h4 className="font-medium text-gray-700 mb-2">Dimensions & Weights</h4>
            <div className="space-y-2" role="list" aria-label="Scoring dimensions">
              {DIMENSIONS.map(({ name, weight, description }) => (
                <div key={name} className="flex gap-2" role="listitem">
                  <span className="font-medium text-gray-700 w-8 shrink-0 tabular-nums">{weight}</span>
                  <div>
                    <span className="font-medium text-gray-700">{name}</span>
                    <span className="text-gray-400"> &mdash; </span>
                    <span className="text-gray-500">{description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-gray-400">
            Data source: GitHub REST API (pull requests, reviews, files changed).
            Methodology version: {methodologyVersion}
          </p>
        </div>
      )}
    </footer>
  );
}
