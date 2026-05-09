import { type InputHTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, className, ...rest },
  ref,
) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input
        ref={ref}
        {...rest}
        className={twMerge(
          'border border-[var(--border)] rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-[var(--ring)] bg-white',
          error ? 'border-red-400' : null,
          className,
        )}
      />
      {error ? <span className="text-red-600 text-xs">{error}</span> : null}
      {!error && hint ? (
        <span className="text-[var(--muted-foreground)] text-xs">{hint}</span>
      ) : null}
    </label>
  );
});
