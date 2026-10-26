import React from 'react';

const Chip = ({ children, variant = 'neutral', onClose, className = '' }) => {
  const variants = {
    red: "bg-red-subtle text-signal-red border-red-muted-border",
    neutral: "bg-white text-slate-muted border-silver-gray",
    active: "bg-charcoal text-white border-charcoal-border",
    silver: "bg-silver-light text-charcoal border-silver-gray",
    teal: "bg-silver-light text-charcoal border-silver-gray",
    amber: "bg-red-subtle text-signal-red border-red-muted-border",
    peach: "bg-red-subtle text-signal-red border-red-muted-border",
    pink: "bg-red-subtle text-signal-red border-red-muted-border",
  };

  return (
    <div className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border font-body-sm text-body-sm transition-colors ${variants[variant]} ${className}`}>
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} className="hover:opacity-70 focus:outline-none flex items-center justify-center ml-1">
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      )}
    </div>
  );
};

export default Chip;
