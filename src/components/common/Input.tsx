import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  leftIcon,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-400/70 pointer-events-none">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full bg-obsidian-950 border ${
            error ? 'border-red-500/70' : 'border-ivory-100/15 focus:border-gold-400'
          } ${
            leftIcon ? 'pl-10 pr-3.5' : 'px-3.5'
          } py-2.5 text-sm text-ivory-50 placeholder-ivory-300/35 outline-none transition-colors rounded-sm ${className}`}
          {...rest}
        />
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      {!error && helperText && <p className="text-[11px] text-ivory-300/60">{helperText}</p>}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full bg-obsidian-950 border ${
          error ? 'border-red-500/70' : 'border-ivory-100/15 focus:border-gold-400'
        } px-3.5 py-2.5 text-sm text-ivory-50 placeholder-ivory-300/35 outline-none transition-colors rounded-sm ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
};
