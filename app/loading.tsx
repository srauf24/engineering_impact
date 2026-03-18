function SkeletonCard() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col gap-4 animate-pulse min-w-[240px]">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 bg-gray-200 rounded" />
          <div className="h-3 w-20 bg-gray-100 rounded" />
        </div>
      </div>
      <div className="h-8 w-16 bg-gray-200 rounded" />
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-28 h-3 bg-gray-100 rounded" />
            <div className="flex-1 h-2.5 bg-gray-100 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Loading() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header skeleton */}
      <div className="w-full max-w-7xl mx-auto px-4 py-4 animate-pulse">
        <div className="h-7 w-80 bg-gray-200 rounded mb-2" />
        <div className="h-4 w-64 bg-gray-100 rounded mb-3" />
        <div className="flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-4 w-32 bg-gray-100 rounded" />
          ))}
        </div>
      </div>

      {/* Cards skeleton */}
      <div className="w-full max-w-7xl mx-auto px-4">
        <div className="h-5 w-56 bg-gray-200 rounded mb-3" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>

      {/* Detail placeholder skeleton */}
      <div className="w-full max-w-7xl mx-auto px-4 mt-4">
        <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8">
          <div className="h-4 w-64 bg-gray-100 rounded mx-auto" />
        </div>
      </div>
    </main>
  );
}
