import React from 'react';

const ProgressBar = ({ percent = 0, colorClass = 'bg-signal-red', className = '' }) => {
  const safePercent = Math.min(Math.max(0, percent), 100);
  
  return (
    <div className={`w-full h-2 bg-silver-light rounded-full overflow-hidden border border-silver-gray ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`} style={{ width: `${safePercent}%` }}></div>
    </div>
  );
};

export default ProgressBar;
