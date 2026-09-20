import React, { useState } from 'react';

const PasswordInput = ({ label, id, value, onChange, placeholder = "••••••••", error }) => {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label htmlFor={id} className="font-label-md text-label-md text-text-secondary">{label}</label>}
      <div className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3 text-text-tertiary text-[18px]">lock</span>
        <input
          type={show ? 'text' : 'password'}
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full pl-9 pr-10 py-2 h-[42px] bg-canvas-bg border ${error ? 'border-semantic-red' : 'border-border-subtle'} rounded-xl text-text-primary placeholder:text-text-tertiary font-body-sm text-body-sm focus:outline-none focus:border-primary-container transition-colors`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 text-text-tertiary hover:text-text-primary focus:outline-none"
        >
          <span className="material-symbols-outlined text-[18px]">
            {show ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default PasswordInput;