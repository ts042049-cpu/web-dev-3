import { Star } from 'lucide-react';

export default function RatingStars({ average = 0, count = 0, showCount = true, size = 'sm' }) {
  const starSize = size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const rounded = Math.round(Number(average || 0) * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${average} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.floor(rounded);
          const half = !filled && star - 0.5 <= rounded;
          return (
            <Star
              key={star}
              className={`${starSize} ${
                filled || half ? 'fill-champagne-400 text-champagne-400' : 'text-neutral-300'
              }`}
            />
          );
        })}
      </div>
      {showCount && (
        <span className="text-xs text-neutral-500 tabular-nums">
          {Number(average || 0).toFixed(1)} {count > 0 ? `(${count})` : ''}
        </span>
      )}
    </div>
  );
}
