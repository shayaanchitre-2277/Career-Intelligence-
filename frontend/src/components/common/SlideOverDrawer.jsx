import React from 'react';

const SlideOverDrawer = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-charcoal/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl border-l border-silver-gray flex flex-col animate-in slide-in-from-right duration-300 text-charcoal">
        <div className="flex items-center justify-between px-space-lg py-space-md border-b border-silver-gray">
          <h2 className="font-headline-sm text-headline-sm text-charcoal font-semibold">{title}</h2>
          <button onClick={onClose} className="p-2 -mr-2 text-slate-muted hover:text-charcoal rounded-sm transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-space-lg bg-silver-light">
          {children}
        </div>
      </div>
    </div>
  );
};

export default SlideOverDrawer;