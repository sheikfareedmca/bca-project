import { motion } from 'framer-motion';

export default function StatCard({ label, value, note, icon = 'bi-graph-up', accent }) {
  return (
    <motion.div
      className="metric-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="metric-head">
        <span className="metric-label">{label}</span>
        <span className="metric-icon" style={accent ? { background: accent.bg, color: accent.fg } : undefined}>
          <i className={`bi ${icon}`} />
        </span>
      </div>
      <div className="metric-value">{value}</div>
      {note ? <div className="metric-note">{note}</div> : null}
    </motion.div>
  );
}
