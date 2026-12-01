import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Field({ label, hint, error, type = 'text', className = '', ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} type={isPassword && show ? 'text' : type} className={`input ${isPassword ? 'pr-12' : ''} ${error ? 'border-coral-ink focus:border-coral-ink focus:ring-coral/20' : ''}`}
          aria-invalid={!!error} aria-describedby={error || hint ? `${id}-d` : undefined} {...props} />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-ink-3 hover:text-ink">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {(error || hint) && <p id={`${id}-d`} className={`text-[13px] ${error ? 'text-coral-ink font-medium' : 'text-ink-3'}`}>{error || hint}</p>}
    </div>
  );
}
