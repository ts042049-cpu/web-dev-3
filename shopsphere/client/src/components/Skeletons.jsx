export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="aspect-square w-full rounded-xl skeleton-shimmer mb-3" />
      <div className="h-3 w-20 rounded skeleton-shimmer mb-2" />
      <div className="h-4 w-4/5 rounded skeleton-shimmer mb-2" />
      <div className="h-3.5 w-24 rounded skeleton-shimmer mb-2" />
      <div className="h-4 w-16 rounded skeleton-shimmer" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-2 gap-12">
      <div>
        <div className="aspect-square w-full rounded-2xl skeleton-shimmer mb-4" />
        <div className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-square rounded-lg skeleton-shimmer" />
          ))}
        </div>
      </div>
      <div className="space-y-5 py-2">
        <div className="h-4 w-28 rounded skeleton-shimmer" />
        <div className="h-9 w-3/4 rounded skeleton-shimmer" />
        <div className="h-5 w-36 rounded skeleton-shimmer" />
        <div className="h-8 w-28 rounded skeleton-shimmer" />
        <div className="h-24 w-full rounded skeleton-shimmer" />
        <div className="h-12 w-full rounded-lg skeleton-shimmer" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 5, rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-neutral-100">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="py-4 px-4">
              <div className="h-4 w-full max-w-[140px] rounded skeleton-shimmer" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
