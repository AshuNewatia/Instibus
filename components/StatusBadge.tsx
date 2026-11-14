import { Check, Clock3, X, Minus } from 'lucide-react';

export default function StatusBadge({ status }: { status: string }) {
  const value = status.toLowerCase();
  const cancelled = value.includes('cancel');
  const warning = /wait|pending/.test(value);
  const danger = /full|reject|error|fail/.test(value);
  const Icon = cancelled ? Minus : warning ? Clock3 : danger ? X : Check;
  return <span className={`status-badge ${cancelled ? 'status-cancelled' : warning ? 'status-warning' : danger ? 'status-danger' : 'status-confirmed'}`}><Icon size={14} aria-hidden="true" /><span>{status}</span></span>;
}
