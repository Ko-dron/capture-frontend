import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import Field from '../../components/ui/Field';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../utils/format';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = 'Sign in · Ora'; }, []);
  if (isAuthenticated) return <Navigate to={location.state?.from || '/events'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(location.state?.from || '/events', { replace: true });
    } catch (err) {
      setError(err?.response?.status === 401 ? 'That username and password don’t match.' : apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to see your events."
      footer={<>New to Ora? <Link to="/register" className="font-semibold text-teal hover:underline">Create an account</Link></>}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Username" autoComplete="username" autoCapitalize="none" value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        <Field label="Password" type="password" autoComplete="current-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {error && <p role="alert" className="text-sm font-medium text-coral-ink bg-coral-soft rounded-xl px-4 py-3">{error}</p>}
        <button type="submit" className="btn-primary btn-lg w-full" disabled={busy || !form.username || !form.password}>
          {busy ? <Spinner size={20} /> : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
