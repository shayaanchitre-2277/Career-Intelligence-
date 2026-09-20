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
  const baseClasses = "inline-flex items-center justify-center gap-1.5 transition-colors font-title-sm text-title-sm px-space-sm py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-container";
  
  const variants = {
    primary: "bg-primary-container text-on-primary hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed",
    secondary: "bg-surface-card text-text-primary border border-border-strong hover:bg-canvas-bg disabled:opacity-50 disabled:cursor-not-allowed",
    ghost: "bg-transparent text-text-secondary hover:bg-surface-container hover:text-text-primary disabled:opacity-50",
    destructive: "bg-surface-card text-semantic-red border border-semantic-red-light hover:bg-semantic-red-light hover:border-semantic-red disabled:opacity-50",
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
