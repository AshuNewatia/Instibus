import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

export default function ErrorNotice({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div role="alert" className={`error-notice ${className}`}><AlertCircle size={20} aria-hidden="true" /><div>{children}</div></div>;
}
