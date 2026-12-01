// Shared motion tokens. Values follow the Ora motion board:
// taps 100-200ms, panels 200-400ms, photos moving between places 400-600ms,
// exits about a third faster than entrances.
export const ease = {
  out: [0, 0, 0.2, 1],
  in: [0.4, 0, 1, 1],
  inOut: [0.4, 0, 0.2, 1],
};

export const spring = {
  smooth: { type: 'spring', stiffness: 300, damping: 30 },
  snappy: { type: 'spring', stiffness: 500, damping: 30 },
  photo: { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 },
};

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: ease.out } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.2, ease: ease.in } },
};

export const stagger = (step = 0.07, max = 0.6) => ({
  hidden: {},
  show: { transition: { staggerChildren: step, delayChildren: 0, staggerDirection: 1 } },
  max,
});

export const page = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: ease.in } },
};
