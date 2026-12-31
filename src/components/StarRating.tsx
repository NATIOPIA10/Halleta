import {Star} from 'lucide-react';

interface StarDisplayProps {
  rating: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
}

export function StarDisplay({rating, size = 'sm', showValue = false}: StarDisplayProps) {
  const rounded = Math.round(rating);
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5 stars`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= rounded ? 'fill-[#C5A46D] text-[#C5A46D]' : 'text-[#D6CBB8]'
            }`}
            strokeWidth={1.5}
          />
        ))}
      </span>
      {showValue && (
        <span className="text-sm font-medium text-[#39291F] tabular-nums ml-0.5">
          {rating > 0 ? rating.toFixed(1) : '—'}
        </span>
      )}
    </span>
  );
}

interface StarInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export function StarInput({value, onChange}: StarInputProps) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Rating out of 5 stars">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            onClick={() => onChange(star)}
            className="p-1.5 rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#A47750] cursor-pointer"
          >
            <Star
              className={`w-6 h-6 transition-colors ${
                active ? 'fill-[#C5A46D] text-[#A47750]' : 'text-[#C8BCAE] hover:text-[#C5A46D]'
              }`}
              strokeWidth={1.6}
            />
          </button>
        );
      })}
      <span className="ml-2 text-sm text-[#6B5748] tabular-nums">
        {value > 0 ? `${value} / 5` : 'Select rating'}
      </span>
    </div>
  );
}
