import React from 'react';

const Button = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  icon, 
  onClick, 
  disabled = false,
  type = 'button'
}) => {
  const baseClasses = "inline-flex items-center justify-center gap-1.5 transition-all font-title-sm text-title-sm px-space-sm py-2 rounded-sm focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-charcoal";
  
  const variants = {
    primary: "bg-charcoal text-white hover:bg-charcoal-dark disabled:opacity-50 disabled:cursor-not-allowed shadow-xs",
    accent: "bg-signal-red text-white hover:bg-signal-red-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-xs",
    secondary: "bg-white text-charcoal border border-silver-gray hover:bg-silver-light disabled:opacity-50 disabled:cursor-not-allowed shadow-xs",
    ghost: "bg-transparent text-slate-muted hover:bg-silver-light hover:text-charcoal disabled:opacity-50",
    destructive: "bg-white text-signal-red border border-red-muted-border hover:bg-red-subtle disabled:opacity-50",
    danger: "bg-signal-red text-white hover:bg-signal-red-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-xs",
  };

  return (
    <button
      type={type}
      className={`${baseClasses} ${variants[variant]} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span className="material-symbols-outlined text-[18px]">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
