export function CapacityBar({ confirmed, capacity }: { confirmed: number; capacity: number }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((confirmed / capacity) * 100)) : 0;
  const available = Math.max(0, capacity - confirmed);

  let fillColor = 'var(--success)';
  if (pct >= 100) fillColor = 'var(--danger)';
  else if (pct >= 75) fillColor = 'var(--warning)';

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '12px',
          marginBottom: '6px',
          color: 'var(--ink-secondary)',
        }}
      >
        <span className="mono">
          {confirmed} / {capacity} seats filled
        </span>
        <span className="mono" style={{ fontWeight: 600, color: available === 0 ? 'var(--danger)' : 'var(--ink-primary)' }}>
          {available === 0 ? 'Full' : `${available} left`}
        </span>
      </div>
      <div className="cap-track">
        <div className="cap-fill" style={{ width: `${pct}%`, backgroundColor: fillColor }} />
      </div>
    </div>
  );
}
