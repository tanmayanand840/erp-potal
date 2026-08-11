export type BadgeValue =
  | 'CONFIRMED' | 'IN_STOCK' | 'ACTIVE'
  | 'DRAFT' | 'LEAD'
  | 'CANCELLED' | 'INACTIVE' | 'LOW_STOCK'
  | string;

const STYLES: Record<string, { dot: string; badge: string; label?: string }> = {
  CONFIRMED:  { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  IN_STOCK:   { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  ACTIVE:     { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  DRAFT:      { dot: 'bg-amber-400',   badge: 'bg-amber-50  text-amber-700  ring-amber-200' },
  LEAD:       { dot: 'bg-blue-400',    badge: 'bg-blue-50   text-blue-700   ring-blue-200' },
  LOW_STOCK:  { dot: 'bg-red-400',     badge: 'bg-red-50    text-red-700    ring-red-200',   label: 'Low Stock' },
  CANCELLED:  { dot: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-600  ring-slate-200' },
  INACTIVE:   { dot: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-600  ring-slate-200' },
};

export function StatusBadge({ value }: { value: string }) {
  const s = STYLES[value] ?? { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-600 ring-slate-200' };
  const label = s.label ?? value.replace('_', ' ');

  return (
    <span className={`badge ring-1 ${s.badge}`}>
      <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${s.dot}`} />
      {label}
    </span>
  );
}
