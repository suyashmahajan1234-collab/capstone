import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { BookingItem } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getMyBookings();
      setBookings(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load bookings' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (b: BookingItem) => {
    setBusyId(b.id);
    setFeedback(null);
    try {
      await api.cancelBooking(b.id);
      setFeedback({ type: 'success', text: `Booking ${b.bookingCode} cancelled and seat released.` });
      await loadBookings();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Could not cancel booking' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Bookings</h1>
          <p className="page-subtitle">Your complete registration history, booking codes, and seat cancellations.</p>
        </div>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading booking history...</p>
      ) : bookings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
          You have not registered for any events yet.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booking Code</th>
                <th>Event</th>
                <th>Schedule & Venue</th>
                <th>Status</th>
                <th>Booked On</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const isPast = new Date(b.eventEndDateTime) < new Date();
                return (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {b.bookingCode}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.eventTitle}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{b.eventCategory}</div>
                    </td>
                    <td>
                      <div>{new Date(b.eventStartDateTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{b.eventVenue}</div>
                    </td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                      {new Date(b.bookedAt).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {b.status === 'Confirmed' && !isPast && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          disabled={busyId === b.id}
                          onClick={() => handleCancel(b)}
                        >
                          {busyId === b.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
