export default function LoadingState({ label, compact = false }: { label: string; compact?: boolean }) {
  return <div role="status" className={`loading-state ${compact ? 'loading-compact' : ''}`}><p className="text-muted">{label}</p><div aria-hidden="true" className="skeleton-lines"><span /><span /><span /></div></div>;
}
