import React from 'react';

const Badge = ({ children, variant = 'neutral', dot = false, className = '' }) => {
  const variants = {
    teal: "bg-semantic-teal-light border-semantic-teal-dark/20 text-semantic-teal-dark",
    amber: "bg-semantic-amber-light border-semantic-amber-dark/20 text-semantic-amber-dark",
    red: "bg-semantic-red-light border-semantic-red-dark/20 text-semantic-red",
    neutral: "bg-surface-container text-on-surface-variant",
  };

  const dotColors = {
    teal: "bg-semantic-teal-dark",
    amber: "bg-semantic-amber-dark",
    red: "bg-semantic-red",
    neutral: "bg-on-surface-variant",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-label-sm text-label-sm font-semibold tracking-wider ${variants[variant]} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`}></span>}
      {children}
    </span>
  );
};

export default Badge;
