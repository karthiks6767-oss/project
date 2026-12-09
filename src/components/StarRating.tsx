import React from 'react';
import { Star } from 'lucide-react';

interface StarDisplayProps {
  rating: number;
  size?: 'sm' | 'md';
  showNumeric?: boolean;
}

export const StarDisplay: React.FC<StarDisplayProps> = ({
  rating,
  size = 'sm',
  showNumeric = true,
}) => {
  const rounded = Math.round(rating);
  const iconClass = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= rounded
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-100 text-slate-300'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
      {showNumeric && (
        <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
};

interface StarPickerProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
}

export const StarPicker: React.FC<StarPickerProps> = ({ label, value, onChange }) => {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${label} ${star} out of 5`}
            className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Star
              className={`h-5 w-5 ${
                star <= value
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-white text-slate-300 hover:text-amber-300'
              }`}
            />
          </button>
        ))}
        <span className="ml-2 w-8 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
          {value}/5
        </span>
      </div>
    </div>
  );
};
