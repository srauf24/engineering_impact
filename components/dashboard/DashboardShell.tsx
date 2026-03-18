"use client";

import { useState } from "react";
import type { EngineerImpact } from "@/lib/types";
import { EngineerCard } from "./EngineerCard";
import { EngineerDetailPanel } from "./EngineerDetailPanel";

interface DashboardShellProps {
  engineers: EngineerImpact[];
}

export function DashboardShell({ engineers }: DashboardShellProps) {
  const [selectedUsername, setSelectedUsername] = useState<string | null>(null);

  const handleSelect = (username: string) => {
    setSelectedUsername((prev) => (prev === username ? null : username));
  };

  const selectedEngineer =
    engineers.find((e) => e.username === selectedUsername) ?? null;

  return (
    <>
      <section className="w-full max-w-7xl mx-auto px-4" aria-label="Top engineers">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">
          Top 5 Most Impactful Engineers
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {engineers.map((engineer) => (
            <EngineerCard
              key={engineer.username}
              engineer={engineer}
              isSelected={selectedUsername === engineer.username}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </section>

      <section
        className="w-full max-w-7xl mx-auto px-4 mt-4"
        aria-label="Engineer details"
      >
        <EngineerDetailPanel engineer={selectedEngineer} />
      </section>
    </>
  );
}
