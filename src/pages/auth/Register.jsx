import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import Field from '../../components/ui/Field';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../utils/format';

function passwordProblem(p) {
  if (p.length < 8) return 'At least 8 characters';
  if (!/[A-Z]/.test(p)) return 'Add an uppercase letter';
  if (!/[a-z]/.test(p)) return 'Add a lowercase letter';
  if (!/\d/.test(p)) return 'Add a number';
  return '';
}

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = 'Create account · Ora'; }, []);
  if (isAuthenticated) return <Navigate to="/events" replace />;

  const userProblem = form.username && !/^[a-zA-Z0-9_]{3,50}$/.test(form.username) ? '3 to 50 letters, numbers or underscores' : '';
  const pwProblem = form.password ? passwordProblem(form.password) : '';

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (userProblem || pwProblem || !form.username || !form.password) return;
    setError('');
    setBusy(true);
    try {
      await register({ username: form.username.trim(), password: form.password });
      navigate('/events?new=1', { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Free to start. You’ll set up your first event next."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-teal hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Username" autoComplete="username" autoCapitalize="none" value={form.username}
          error={touched ? userProblem : ''} hint="Letters, numbers and underscores"
          onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password}
          error={touched ? pwProblem : ''} hint={pwProblem || 'Looks good'}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p role="alert" className="text-sm font-medium text-coral-ink bg-coral-soft rounded-xl px-4 py-3">{error}</p>}
        <button type="submit" className="btn-primary btn-lg w-full" disabled={busy}>
          {busy ? <Spinner size={20} /> : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
