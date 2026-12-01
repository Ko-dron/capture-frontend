export default function Spinner({ size = 28, className = '', label = 'Loading' }) {
  return (
    <span role="status" aria-label={label} className={`inline-block ${className}`}>
      <span
        className="block rounded-full border-[3px] border-teal/20 border-t-teal animate-spin"
        style={{ width: size, height: size }}
      />
    </span>
  );
}

export function PageSpinner() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spinner />
    </div>
  );
}
