import Image from "next/image";
import { Trophy } from "lucide-react";
import { EngineerImpact } from "@/lib/types";
import { ImpactBreakdown } from "./ImpactBreakdown";
import { StatTooltip } from "./StatTooltip";

interface EngineerCardProps {
  engineer: EngineerImpact;
  isSelected?: boolean;
  onSelect?: (username: string) => void;
}

function RankBadge({ rank }: { rank: number }) {
  const colors =
    rank === 1
      ? "bg-yellow-50 text-yellow-700 border-yellow-200"
      : rank === 2
        ? "bg-gray-50 text-gray-600 border-gray-200"
        : rank === 3
          ? "bg-orange-50 text-orange-700 border-orange-200"
          : "bg-gray-50 text-gray-500 border-gray-200";

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${colors}`}
      aria-label={`Rank ${rank}`}
    >
      {rank <= 3 && <Trophy className="h-3 w-3" aria-hidden="true" />}
      #{rank}
    </span>
  );
}

export function EngineerCard({ engineer, isSelected = false, onSelect }: EngineerCardProps) {
  const {
    username,
    avatarUrl,
    impactScore,
    rank,
    dimensions,
    highlights,
    rawStats,
  } = engineer;

  const selectedStyles = isSelected
    ? "ring-2 ring-blue-500 border-blue-300 shadow-md"
    : "hover:shadow-md hover:border-gray-300";

  return (
    <article
      className={`rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-200 p-5 flex flex-col gap-4 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-1 min-w-[240px] ${onSelect ? "cursor-pointer" : ""} ${selectedStyles}`}
      aria-label={`Impact profile for ${username}`}
      aria-selected={isSelected}
      onClick={() => onSelect?.(username)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.(username);
        }
      }}
      tabIndex={onSelect ? 0 : undefined}
    >
      {/* Header: Avatar + Username + Rank */}
      <div className="flex items-center gap-3">
        <Image
          src={avatarUrl || `https://github.com/${username}.png?size=80`}
          alt={`${username}'s avatar`}
          width={40}
          height={40}
          className="h-10 w-10 rounded-full bg-gray-100"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              @{username}
            </h3>
            <RankBadge rank={rank} />
          </div>
          <span className="inline-block mt-0.5 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
            {highlights.primaryStrength}
          </span>
        </div>
      </div>

      {/* Impact Score */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-gray-900 tabular-nums">
          {impactScore}
        </span>
        <span className="text-xs text-gray-400">/ 100</span>
      </div>

      {/* Dimension Breakdown */}
      <ImpactBreakdown dimensions={dimensions} />

      {/* Notable Stats */}
      {highlights.notableStats.length > 0 && (
        <ul className="space-y-0.5">
          {highlights.notableStats.map((stat, i) => (
            <li key={i} className="text-xs text-gray-500">
              {stat}
            </li>
          ))}
        </ul>
      )}

      {/* Expandable Raw Stats */}
      <StatTooltip rawStats={rawStats} dimensions={dimensions} />
    </article>
  );
}
