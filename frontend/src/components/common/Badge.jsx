import React from 'react';

const Badge = ({ children, variant = 'neutral', dot = false, className = '' }) => {
  const variants = {
    red: "bg-red-subtle border-red-muted-border text-signal-red",
    charcoal: "bg-charcoal text-white border-charcoal-border",
    silver: "bg-silver-light border-silver-gray text-charcoal",
    neutral: "bg-silver-light border-silver-gray text-slate-muted",
    amber: "bg-red-subtle border-red-muted-border text-signal-red",
    peach: "bg-red-subtle border-red-muted-border text-signal-red",
    pink: "bg-red-subtle border-red-muted-border text-signal-red",
    plum: "bg-charcoal text-white border-charcoal-border",
    teal: "bg-silver-light border-silver-gray text-charcoal",
  };

  const dotColors = {
    red: "bg-signal-red",
    charcoal: "bg-white",
    silver: "bg-signal-red",
    neutral: "bg-slate-muted",
    amber: "bg-signal-red",
    peach: "bg-signal-red",
    pink: "bg-signal-red",
    plum: "bg-white",
    teal: "bg-signal-red",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-label-sm text-label-sm font-semibold tracking-wider ${variants[variant]} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`}></span>}
      {children}
    </span>
  );
};

export default Badge;
