import React from 'react';

const Card = ({ children, className = '', title, subtitle, icon, action, onClick }) => {
  const hasCustomBg = /(?:^|\s)bg-/.test(className);
  return (
    <div className={`${hasCustomBg ? '' : 'bg-white'} rounded-sm border border-silver-gray p-space-lg flex flex-col shadow-xs ${className}`} onClick={onClick}>
      {(title || icon || action) && (
        <div className="flex items-start justify-between gap-space-sm mb-space-md">
          <div className="flex flex-col">
            {subtitle && <span className="font-label-sm text-label-sm uppercase tracking-wider text-slate-muted">{subtitle}</span>}
            {title && <h2 className="font-headline-sm text-headline-sm text-charcoal font-semibold">{title}</h2>}
          </div>
          {icon && !action && (
            <div className="w-9 h-9 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center text-charcoal">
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
