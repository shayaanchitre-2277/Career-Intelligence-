import React from 'react';

const Modal = ({ isOpen, onClose, title, children, footer }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-charcoal/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white rounded-sm shadow-xl border border-silver-gray w-full max-w-md max-h-full flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-charcoal">
        <div className="flex items-center justify-between p-space-md border-b border-silver-gray">
          <h3 className="font-title-md text-title-md text-charcoal font-semibold">{title}</h3>
          <button onClick={onClose} className="p-1 text-slate-muted hover:text-charcoal rounded-sm transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-space-md overflow-y-auto">
          {children}
        </div>
        {footer && (
          <div className="p-space-md bg-silver-light border-t border-silver-gray flex justify-end gap-space-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;