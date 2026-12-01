import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Logo from '../ui/Logo';
import { PrivacyPill } from '../ui/Pills';

const tiles = [
  ['from-[#E9B98F] to-[#9C5B3B]', -6, 0],
  ['from-[#C9D3C0] to-[#5E7058]', 2, 0.08],
  ['from-[#F1D7B6] to-[#C27B54]', 7, 0.16],
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden lg:flex flex-col justify-between bg-peach p-12 relative overflow-hidden">
        <Link to="/" aria-label="Ora home"><Logo size={30} /></Link>
        <div className="relative h-[340px]" aria-hidden="true">
          {tiles.map(([g, r, d], i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 24, rotate: r }}
              animate={{ opacity: 1, y: 0, rotate: r, transition: { delay: d, duration: 0.6, ease: [0, 0, 0.2, 1] } }}
              className={`absolute w-48 h-60 rounded-xl border-[6px] border-white shadow-lift bg-gradient-to-br ${g}`}
              style={{ left: `${8 + i * 26}%`, top: i === 1 ? 0 : 36 }} />
          ))}
        </div>
        <div className="flex flex-col gap-4 max-w-md">
          <h2 className="text-4xl font-bold leading-[1.05]">Every guest’s photos. Only you decide who sees them.</h2>
          <PrivacyPill tone="solid" className="self-start">Private by default · links expire</PrivacyPill>
        </div>
      </aside>
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm mx-auto flex flex-col gap-8">
          <Link to="/" className="lg:hidden" aria-label="Ora home"><Logo size={28} /></Link>
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl font-bold">{title}</h1>
            {subtitle && <p className="text-ink-2">{subtitle}</p>}
          </div>
          {children}
          {footer && <p className="text-sm text-ink-2">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
