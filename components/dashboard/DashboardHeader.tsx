import { GitBranch, Users, Calendar, BarChart3 } from "lucide-react";
import { DashboardData } from "@/lib/types";

interface DashboardHeaderProps {
  metadata: DashboardData["metadata"];
}

export function DashboardHeader({ metadata }: DashboardHeaderProps) {
  const generatedDate = new Date(metadata.generatedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="w-full max-w-7xl mx-auto px-4 py-4">
      <div className="flex flex-col gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Engineering Impact Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Measuring what matters — beyond lines of code
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-4 w-4 text-gray-400" aria-hidden="true" />
            <span>{metadata.repository}</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-gray-400" aria-hidden="true" />
            <span>Last {metadata.periodDays} days</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-gray-400" aria-hidden="true" />
            <span>{metadata.totalPRsAnalyzed} PRs analyzed</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-gray-400" aria-hidden="true" />
            <span>{metadata.totalEngineers} engineers</span>
          </span>

          <span className="ml-auto text-xs text-gray-400">
            Generated {generatedDate} &middot; v{metadata.methodologyVersion}
          </span>
        </div>
      </div>
    </header>
  );
}
