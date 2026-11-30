export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let cls = 'badge-neutral';
  if (normalized === 'published' || normalized === 'confirmed') cls = 'badge-published';
  else if (normalized === 'draft') cls = 'badge-draft';
  else if (normalized === 'cancelled') cls = 'badge-cancelled';
  else if (normalized === 'completed') cls = 'badge-neutral';

  return <span className={`badge ${cls}`}>{status}</span>;
}

export function RoleBadge({ role }: { role: string }) {
  if (role === 'SuperAdmin') return <span className="badge badge-accent">Super Admin</span>;
  if (role === 'EventOrganiser') return <span className="badge badge-warning">Event Organiser</span>;
  return <span className="badge badge-neutral">Participant</span>;
}
