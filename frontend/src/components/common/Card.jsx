import React from 'react';

const Card = ({ children, className = '', title, subtitle, icon, action, onClick }) => {
  return (
    <div className={`bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm flex flex-col ${className}`} onClick={onClick}>
      {(title || icon || action) && (
        <div className="flex items-start justify-between gap-space-sm mb-space-md">
          <div className="flex flex-col">
            {subtitle && <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">{subtitle}</span>}
            {title && <h2 className="font-title-md text-title-md text-text-primary">{title}</h2>}
          </div>
          {icon && !action && (
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <span className="material-symbols-outlined text-[20px]">{icon}</span>
            </div>
          )}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="flex-1 flex flex-col min-h-0">
        {children}
      </div>
    </div>
  );
};

export default Card;
