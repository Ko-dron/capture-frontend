import { Clock } from 'lucide-react';

export default function Expired() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-8 text-center">
      <span className="w-16 h-16 rounded-2xl bg-peach text-teal flex items-center justify-center"><Clock size={30} /></span>
      <h1 className="text-3xl font-bold">This link has expired</h1>
      <p className="text-ink-2 max-w-sm">Shared galleries on Ora only last a short while, to keep everyone’s photos private. Ask the host for a new link.</p>
    </div>
  );
}
