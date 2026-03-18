"use client";

import { useState } from "react";

interface ScoreTooltipProps {
  label: string;
  details: string[];
}

export function ScoreTooltip({ label, details }: ScoreTooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      <button
        type="button"
        className="text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
        aria-label={`Details for ${label}`}
        tabIndex={0}
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <text x="8" y="12" textAnchor="middle" fontSize="10" fill="currentColor">i</text>
        </svg>
      </button>

      {visible && (
        <div
          role="tooltip"
          className="absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-lg"
        >
          <p className="font-medium mb-1">{label}</p>
          <ul className="space-y-0.5">
            {details.map((detail, i) => (
              <li key={i} className="text-gray-300">{detail}</li>
            ))}
          </ul>
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
}
