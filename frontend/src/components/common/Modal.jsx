import React from 'react';

const Modal = ({ isOpen, onClose, title, children, footer }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-surface-card rounded-2xl shadow-xl border border-border-subtle w-full max-w-md max-h-full flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-space-md border-b border-border-subtle">
          <h3 className="font-title-md text-title-md text-text-primary">{title}</h3>
          <button onClick={onClose} className="p-1 text-text-tertiary hover:text-text-primary rounded-lg transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-space-md overflow-y-auto">
          {children}
        </div>
        {footer && (
          <div className="p-space-md bg-canvas-bg border-t border-border-subtle flex justify-end gap-space-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;