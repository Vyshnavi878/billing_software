import React, { useState, useRef, useEffect, useId } from 'react';
import {
  Eye, EyeOff, Lock, AlertCircle, CheckCircle2, Info, AlertTriangle, RefreshCw,
} from 'lucide-react';

// ─── Auth Alert Banner ────────────────────────────────────────────────────────

export interface AuthAlertProps {
  variant?: 'error' | 'success' | 'info' | 'warning';
  children: React.ReactNode;
  className?: string;
}

export const AuthAlert: React.FC<AuthAlertProps> = ({
  variant = 'error',
  children,
  className = '',
}) => {
  const styles = {
    error: {
      container: 'bg-rose-50 border-rose-200 text-rose-700',
      icon: AlertCircle,
      iconColor: 'text-rose-500',
    },
    success: {
      container: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      icon: CheckCircle2,
      iconColor: 'text-emerald-500',
    },
    info: {
      container: 'bg-indigo-50 border-indigo-200 text-indigo-700',
      icon: Info,
      iconColor: 'text-indigo-500',
    },
    warning: {
      container: 'bg-amber-50 border-amber-200 text-amber-800',
      icon: AlertTriangle,
      iconColor: 'text-amber-500',
    },
  }[variant];

  const Icon = styles.icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 p-3.5 border rounded-xl text-sm animate-fade-in ${styles.container} ${className}`}
    >
      <Icon className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${styles.iconColor}`} aria-hidden="true" />
      <div className="font-medium leading-snug text-xs sm:text-sm">{children}</div>
    </div>
  );
};

// ─── Password Input with Show/Hide toggle ─────────────────────────────────────

export interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  labelRight?: React.ReactNode;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      label = 'Password',
      labelRight,
      error,
      hint,
      id,
      required,
      className = '',
      containerClassName = '',
      ...props
    },
    ref
  ) => {
    const [show, setShow] = useState(false);
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {(label || labelRight) && (
          <div className="flex items-center justify-between gap-2">
            {label && (
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
                {label}
                {required && (
                  <span className="text-rose-500 ml-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
            )}
            {labelRight}
          </div>
        )}

        <div className="relative">
          <Lock
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={ref}
            id={inputId}
            type={show ? 'text' : 'password'}
            required={required}
            aria-invalid={!!error || undefined}
            className={`input-base pl-10 pr-11 ${error ? 'input-error' : ''} ${className}`}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShow(s => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {error ? (
          <p role="alert" className="text-xs text-rose-600 flex items-center gap-1 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
        ) : null}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

// ─── Password Strength Meter ──────────────────────────────────────────────────

export const PasswordStrengthMeter: React.FC<{
  password: string;
  confirmPassword?: string;
}> = ({ password, confirmPassword }) => {
  const rules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase & lowercase letter', met: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'At least one number', met: /\d/.test(password) },
    { label: 'Special character (!@#$%)', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const score = rules.filter(r => r.met).length;
  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const barColors = [
    'bg-slate-200',
    'bg-rose-500',
    'bg-amber-500',
    'bg-indigo-500',
    'bg-emerald-500',
  ];
  const textColors = [
    'text-slate-400',
    'text-rose-600',
    'text-amber-600',
    'text-indigo-600',
    'text-emerald-600',
  ];

  return (
    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-600">Password Strength</span>
        <span className={`font-bold ${password ? textColors[score] : 'text-slate-400'}`}>
          {password ? labels[score] : 'Enter password'}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map(level => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-colors duration-200 ${
              password && score >= level ? barColors[score] : 'bg-slate-200'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5 text-[11px] text-slate-600">
        {rules.map(rule => (
          <div key={rule.label} className="flex items-center gap-1.5">
            <span
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                rule.met ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
              }`}
            >
              ✓
            </span>
            <span className={rule.met ? 'text-slate-800 font-medium' : 'text-slate-500'}>
              {rule.label}
            </span>
          </div>
        ))}
        {typeof confirmPassword === 'string' && (
          <div className="flex items-center gap-1.5 sm:col-span-2">
            <span
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                password && password === confirmPassword
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              ✓
            </span>
            <span
              className={
                password && password === confirmPassword
                  ? 'text-slate-800 font-medium'
                  : 'text-slate-500'
              }
            >
              Passwords match
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── 6-Digit OTP Input ────────────────────────────────────────────────────────

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string;
  autoFocus?: boolean;
  label?: string;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  value,
  onChange,
  length = 6,
  disabled = false,
  error,
  autoFocus = true,
  label = 'Verification code',
}) => {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  useEffect(() => {
    if (autoFocus) {
      refs.current[0]?.focus();
    }
  }, [autoFocus]);

  const setDigit = (index: number, char: string) => {
    const clean = char.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    const next = [...digits];
    if (clean.length > 1) {
      clean
        .slice(0, length - index)
        .split('')
        .forEach((c, offset) => {
          next[index + offset] = c;
        });
      onChange(next.join(''));
      const focusIdx = Math.min(length - 1, index + clean.length);
      refs.current[focusIdx]?.focus();
      return;
    }

    next[index] = clean;
    onChange(next.join(''));
    if (index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIdx = Math.min(length - 1, pasted.length);
    refs.current[focusIdx]?.focus();
  };

  return (
    <div className="space-y-2">
      <div
        role="group"
        aria-label={label}
        className="grid grid-cols-6 gap-2 sm:gap-2.5"
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={el => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            value={digit}
            disabled={disabled}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={!!error || undefined}
            onChange={e => setDigit(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            onPaste={handlePaste}
            className={`w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-bold font-mono rounded-xl border bg-white text-slate-900
              outline-none transition-all duration-200
              disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed
              ${
                error
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : digit
                  ? 'border-primary-400 bg-primary-50/30 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  : 'border-slate-200 hover:border-slate-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
              }`}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-rose-600 flex items-center gap-1 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

// ─── Resend Countdown Timer ───────────────────────────────────────────────────

export interface ResendTimerProps {
  initialSeconds?: number;
  label?: string;
  onResend: () => void;
  disabled?: boolean;
}

export const ResendTimer: React.FC<ResendTimerProps> = ({
  initialSeconds = 30,
  label = 'Resend code',
  onResend,
  disabled = false,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleClick = () => {
    if (secondsLeft > 0 || disabled) return;
    setSecondsLeft(initialSeconds);
    onResend();
  };

  return (
    <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
      <span>Didn't receive it?</span>
      {secondsLeft > 0 ? (
        <span className="font-semibold text-slate-600 tabular-nums">
          Resend in 0:{String(secondsLeft).padStart(2, '0')}
        </span>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={disabled}
          className="inline-flex items-center gap-1 font-bold text-primary-600 hover:text-primary-700 hover:underline transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
          <span>{label}</span>
        </button>
      )}
    </div>
  );
};

// ─── Auth Success State Card ──────────────────────────────────────────────────

export interface AuthSuccessStateProps {
  title: string;
  description: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const AuthSuccessState: React.FC<AuthSuccessStateProps> = ({
  title,
  description,
  primaryAction,
  secondaryAction,
}) => {
  return (
    <div className="text-center py-4 space-y-5 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
        <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h2>
        <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
          {description}
        </p>
      </div>

      {(primaryAction || secondaryAction) && (
        <div className="pt-1 flex flex-col gap-2.5">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};
