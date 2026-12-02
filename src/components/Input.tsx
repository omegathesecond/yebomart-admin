import clsx from 'clsx';
import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, type = 'text', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    return (
      <div className="space-y-1">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-body">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={clsx(
            'w-full px-4 py-2 bg-shade border rounded-sharp text-ink placeholder-mist focus:outline-none focus:ring-2 focus:ring-ink focus:border-transparent transition-colors',
            error ? 'border-bad' : 'border-line-strong',
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-sm text-bad">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
