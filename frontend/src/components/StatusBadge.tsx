import { motion } from 'framer-motion';

export function StatusBadge({ value }: { value: string }) {
  const tone =
    value === 'CONFIRMED' || value === 'IN_STOCK' || value === 'ACTIVE'
      ? 'bg-emerald-100 text-emerald-700'
      : value === 'DRAFT' || value === 'LEAD'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-slate-100 text-slate-700';

  return (
    <motion.span
      className={`badge inline-flex ${tone}`}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 280, damping: 18 }}
    >
      {value.replace('_', ' ')}
    </motion.span>
  );
}
