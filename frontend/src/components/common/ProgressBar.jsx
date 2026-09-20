import React from 'react';

const ProgressBar = ({ percent = 0, colorClass = 'bg-semantic-teal-dark', className = '' }) => {
  const safePercent = Math.min(Math.max(0, percent), 100);
  
  return (
    <div className={`w-full h-2 bg-canvas-bg rounded-full overflow-hidden border border-border-subtle ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`} style={{ width: `${safePercent}%` }}></div>
    </div>
  );
};

export default ProgressBar;
