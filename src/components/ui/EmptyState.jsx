export default function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-16 px-6">
      {Icon && (
        <span className="w-14 h-14 rounded-2xl bg-peach text-teal flex items-center justify-center mb-1">
          <Icon size={26} aria-hidden="true" />
        </span>
      )}
      <h3 className="text-xl font-bold">{title}</h3>
      {children && <p className="text-ink-2 max-w-sm leading-relaxed">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
