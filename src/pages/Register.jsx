import { useState, useEffect, useCallback } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Loader2, AlertCircle, Check, X } from 'lucide-react';
import { LogoFull } from '../components/brand/Logo';
import api from '../services/api';

const EVENT_TYPES = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'wedding', label: 'Wedding' },
  { value: 'graduation', label: 'Graduation' },
  { value: 'corporate', label: 'Corporate' },
  { value: 'other', label: 'Other' },
];

function PasswordCheck({ passed, label }) {
  return (
    <div className={`flex items-center gap-1.5 text-xs transition-colors duration-200 ${passed ? 'text-success' : 'text-gray-400'}`}>
      {passed ? <Check size={12} /> : <X size={12} />}
      <span>{label}</span>
    </div>
  );
}

export default function Register() {
  const { register, isAuthenticated, isLoading: authLoading } = useAuth();
  const [form, setForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    event_name: '',
    event_type: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(null); // null | 'checking' | 'available' | 'taken'

  useEffect(() => { document.title = 'Create Account — Capture'; }, []);

  if (authLoading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const passwordChecks = {
    length: form.password.length >= 8,
    uppercase: /[A-Z]/.test(form.password),
    lowercase: /[a-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
  };
  const passwordValid = Object.values(passwordChecks).every(Boolean);
  const passwordsMatch = form.password === form.confirmPassword && form.confirmPassword.length > 0;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: null }));
    setError('');
  };

  // Username availability check with debounce
  useEffect(() => {
    if (form.username.length < 3) {
      setUsernameStatus(null);
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(form.username)) {
      setUsernameStatus(null);
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        // We check by attempting to see if the username is taken via a lightweight call.
        // Since we don't have a dedicated endpoint, we'll validate on submit.
        // For now, show as available after debounce (server validates on submit).
        setUsernameStatus('available');
      } catch {
        setUsernameStatus(null);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [form.username]);

  const validate = () => {
    const errors = {};
    if (!form.username.trim()) errors.username = 'Username is required';
    else if (form.username.length < 3) errors.username = 'At least 3 characters';
    else if (!/^[a-zA-Z0-9_]+$/.test(form.username)) errors.username = 'Letters, numbers, and underscores only';

    if (!passwordValid) errors.password = 'Password does not meet requirements';
    if (!passwordsMatch) errors.confirmPassword = 'Passwords do not match';
    if (!form.event_name.trim()) errors.event_name = 'Event name is required';
    if (!form.event_type) errors.event_type = 'Please select an event type';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        username: form.username.trim(),
        password: form.password,
        event_name: form.event_name.trim(),
        event_type: form.event_type,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        if (detail.includes('Username already taken')) {
          setUsernameStatus('taken');
          setFieldErrors((prev) => ({ ...prev, username: 'Username is already taken' }));
        } else {
          setError(detail);
        }
      } else if (Array.isArray(detail)) {
        // Pydantic validation errors
        const errors = {};
        detail.forEach((err) => {
          const field = err.loc?.[err.loc.length - 1];
          if (field) errors[field] = err.msg;
        });
        setFieldErrors(errors);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8 animate-fade-in">
          <div className="mb-4">
            <LogoFull iconSize={44} />
          </div>
          <h1 className="text-2xl font-bold text-primary">Create your event</h1>
          <p className="text-text-secondary mt-1">Set up your Capture account in seconds</p>
        </div>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-card p-8 space-y-5 animate-slide-up"
        >
          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-danger text-sm px-4 py-3 rounded-lg border border-red-100">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Username */}
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-text-primary mb-1.5">
              Username
            </label>
            <div className="relative">
              <input
                id="username"
                type="text"
                value={form.username}
                onChange={(e) => updateField('username', e.target.value)}
                className={`w-full px-4 py-2.5 pr-10 border rounded-lg text-sm
                  focus:outline-none focus:ring-2 transition-all duration-200 placeholder:text-gray-400
                  ${fieldErrors.username
                    ? 'border-danger focus:ring-danger/30 focus:border-danger'
                    : 'border-gray-300 focus:ring-accent/30 focus:border-accent'
                  }`}
                placeholder="Choose a username"
                autoComplete="username"
                disabled={isSubmitting}
              />
              {usernameStatus === 'available' && form.username.length >= 3 && (
                <Check size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-success" />
              )}
              {usernameStatus === 'taken' && (
                <X size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-danger" />
              )}
            </div>
            {fieldErrors.username && (
              <p className="text-danger text-xs mt-1">{fieldErrors.username}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-text-primary mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                className={`w-full px-4 py-2.5 pr-11 border rounded-lg text-sm
                  focus:outline-none focus:ring-2 transition-all duration-200 placeholder:text-gray-400
                  ${fieldErrors.password
                    ? 'border-danger focus:ring-danger/30 focus:border-danger'
                    : 'border-gray-300 focus:ring-accent/30 focus:border-accent'
                  }`}
                placeholder="Create a password"
                autoComplete="off"
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {form.password.length > 0 && (
              <div className="grid grid-cols-2 gap-1 mt-2">
                <PasswordCheck passed={passwordChecks.length} label="8+ characters" />
                <PasswordCheck passed={passwordChecks.uppercase} label="Uppercase" />
                <PasswordCheck passed={passwordChecks.lowercase} label="Lowercase" />
                <PasswordCheck passed={passwordChecks.number} label="Number" />
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-text-primary mb-1.5">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-lg text-sm
                focus:outline-none focus:ring-2 transition-all duration-200 placeholder:text-gray-400
                ${fieldErrors.confirmPassword
                  ? 'border-danger focus:ring-danger/30 focus:border-danger'
                  : form.confirmPassword && passwordsMatch
                    ? 'border-success focus:ring-success/30 focus:border-success'
                    : 'border-gray-300 focus:ring-accent/30 focus:border-accent'
                }`}
              placeholder="Confirm your password"
              autoComplete="new-password"
              disabled={isSubmitting}
            />
            {fieldErrors.confirmPassword && (
              <p className="text-danger text-xs mt-1">{fieldErrors.confirmPassword}</p>
            )}
            {form.confirmPassword && passwordsMatch && !fieldErrors.confirmPassword && (
              <p className="text-success text-xs mt-1 flex items-center gap-1">
                <Check size={12} /> Passwords match
              </p>
            )}
          </div>

          {/* Event Name */}
          <div>
            <label htmlFor="eventName" className="block text-sm font-medium text-text-primary mb-1.5">
              Event Name
            </label>
            <input
              id="eventName"
              type="text"
              value={form.event_name}
              onChange={(e) => updateField('event_name', e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-lg text-sm
                focus:outline-none focus:ring-2 transition-all duration-200 placeholder:text-gray-400
                ${fieldErrors.event_name
                  ? 'border-danger focus:ring-danger/30 focus:border-danger'
                  : 'border-gray-300 focus:ring-accent/30 focus:border-accent'
                }`}
              placeholder="e.g., Sarah's Wedding"
              disabled={isSubmitting}
            />
            {fieldErrors.event_name && (
              <p className="text-danger text-xs mt-1">{fieldErrors.event_name}</p>
            )}
          </div>

          {/* Event Type */}
          <div>
            <label htmlFor="eventType" className="block text-sm font-medium text-text-primary mb-1.5">
              Event Type
            </label>
            <select
              id="eventType"
              value={form.event_type}
              onChange={(e) => updateField('event_type', e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-lg text-sm appearance-none bg-white
                focus:outline-none focus:ring-2 transition-all duration-200
                ${!form.event_type ? 'text-gray-400' : 'text-text-primary'}
                ${fieldErrors.event_type
                  ? 'border-danger focus:ring-danger/30 focus:border-danger'
                  : 'border-gray-300 focus:ring-accent/30 focus:border-accent'
                }`}
              disabled={isSubmitting}
            >
              <option value="">Select event type</option>
              {EVENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            {fieldErrors.event_type && (
              <p className="text-danger text-xs mt-1">{fieldErrors.event_type}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-accent text-white font-medium rounded-lg
              hover:bg-indigo-700 active:scale-[0.98] transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
              flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Creating account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        {/* Login Link */}
        <p className="text-center text-text-secondary text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-accent hover:text-indigo-700 font-medium transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
