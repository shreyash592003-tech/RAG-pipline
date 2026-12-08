import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { EvidenceVerdict } from '../rag/types';

interface VerdictLabelProps {
  verdict: EvidenceVerdict;
  size?: 'sm' | 'md';
}

const VERDICT_META: Record<
  EvidenceVerdict,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  SUPPORTED: {
    label: 'Supported',
    colorClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  PARTIAL: {
    label: 'Partial Evidence',
    colorClass: 'text-[#B45309]',
    Icon: AlertTriangle,
  },
  INSUFFICIENT: {
    label: 'Insufficient · Abstained',
    colorClass: 'text-[#B91C1C]',
    Icon: ShieldAlert,
  },
};

export function VerdictLabel({ verdict, size = 'sm' }: VerdictLabelProps) {
  const { label, colorClass, Icon } = VERDICT_META[verdict];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${colorClass} ${
        size === 'md' ? 'text-sm' : 'text-xs'
      }`}
    >
      <Icon className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{label}</span>
    </span>
  );
}
