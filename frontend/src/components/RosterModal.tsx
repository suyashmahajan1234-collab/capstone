import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import type { BookingItem, EventItem } from '../types';
import { StatusBadge } from './StatusBadge';

export function RosterModal({
  event,
  onClose,
  onChanged,
}: {
  event: EventItem | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [roster, setRoster] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!event) return;
    setLoading(true);
    setError('');
    api
      .getEventRoster(event.id)
      .then(setRoster)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load roster'))
      .finally(() => setLoading(false));
  }, [event]);

  if (!event) return null;

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await api.cancelBooking(bookingId);
      const updated = await api.getEventRoster(event.id);
      setRoster(updated);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
          <div>
            <h2 className="serif-title" style={{ fontSize: 28 }}>
              Participant Roster
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)', fontSize: 14 }}>
              {event.title} — <span className="mono">{event.confirmedCount}/{event.capacity}</span> seats filled
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p style={{ color: 'var(--ink-muted)' }}>Loading participant list...</p>
        ) : roster.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', padding: '20px 0' }}>No bookings recorded for this event yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Participant</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Booked</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {roster.map((b) => (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontSize: 13 }}>
                      {b.bookingCode}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.participantName}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{b.participantEmail}</div>
                    </td>
                    <td>{b.participantDepartment}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                      {new Date(b.bookedAt).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {b.status === 'Confirmed' && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleCancelBooking(b.id)}
                        >
                          Cancel Seat
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
