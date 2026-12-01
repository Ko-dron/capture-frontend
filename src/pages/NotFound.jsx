import { Link } from 'react-router-dom';
import Logo from '../components/ui/Logo';

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-8 text-center">
      <Logo />
      <h1 className="text-4xl font-bold mt-6">Nothing here</h1>
      <p className="text-ink-2 max-w-sm">This page doesn’t exist. If someone sent you a link, it may have expired.</p>
      <Link to="/" className="btn-ghost mt-2">Go to Ora</Link>
    </div>
  );
}
