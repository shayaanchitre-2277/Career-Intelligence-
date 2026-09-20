import React from 'react';

const Chip = ({ children, variant = 'neutral', onClose, className = '' }) => {
  const variants = {
    teal: "bg-semantic-teal-light text-semantic-teal-dark border-semantic-teal-dark/20",
    amber: "bg-semantic-amber-light text-semantic-amber-dark border-semantic-amber-dark/20",
    red: "bg-semantic-red-light text-semantic-red border-semantic-red-dark/20",
    neutral: "bg-surface-card text-text-secondary border-border-subtle",
    active: "bg-primary-container text-on-primary border-primary",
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
