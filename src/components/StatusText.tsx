import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  ShieldBan,
  Users,
} from 'lucide-react';
import type { InterestCategory, LeadStatus } from '../types/expa';

export function CategoryLabel({
  category,
}: {
  category: InterestCategory | null;
}) {
  if (!category) {
    return <span className="text-xs text-slate-400">Unclassified</span>;
  }

  if (category === 'Leadership') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
        <Users className="w-3.5 h-3.5 shrink-0" />
        Leadership
      </span>
    );
  }

  if (category === 'Technical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 whitespace-nowrap">
        <Code2 className="w-3.5 h-3.5 shrink-0" />
        Technical
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
      <Compass className="w-3.5 h-3.5 shrink-0" />
      Others
    </span>
  );
}

export function WorkflowStatusText({ status }: { status: LeadStatus }) {
  switch (status) {
    case 'Contacted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Contacted
        </span>
      );
    case 'Draft Ready':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Draft Ready
        </span>
      );
    case 'Duplicate Blocked':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <ShieldBan className="w-3.5 h-3.5 shrink-0" />
          Duplicate Blocked
        </span>
      );
    case 'Needs Human Action':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Needs Human Action
        </span>
      );
  }
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
