import React from 'react';

const TextInput = ({ label, id, placeholder, type = 'text', value, onChange, icon, error, helperText, required }) => {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={id} className="font-label-md text-label-md text-text-secondary">
          {label} {required && <span className="text-semantic-red">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="material-symbols-outlined absolute left-3 text-text-tertiary text-[18px]">
            {icon}
          </span>
        )}
        <input
          type={type}
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-9' : 'pl-3'} pr-3 py-2 h-[42px] bg-canvas-bg border ${error ? 'border-semantic-red focus:border-semantic-red' : 'border-border-subtle focus:border-primary-container'} rounded-xl text-text-primary placeholder:text-text-tertiary font-body-sm text-body-sm focus:outline-none transition-colors`}
        />
      </div>
      {error && <span className="font-body-sm text-[12px] text-semantic-red">{error}</span>}
      {!error && helperText && <span className="font-body-sm text-[12px] text-text-tertiary">{helperText}</span>}
    </div>
  );
};

export default TextInput;