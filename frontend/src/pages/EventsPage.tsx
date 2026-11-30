import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Search } from 'lucide-react';
import { api } from '../api/client';
import { CapacityBar } from '../components/CapacityBar';
import { StatusBadge } from '../components/StatusBadge';
import type { EventItem } from '../types';

const CATEGORIES = ['All', 'Summit', 'Workshop', 'Networking', 'Training', 'Townhall', 'Corporate'];

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getEvents({ search, category, status: 'Published' });
      setEvents(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load events' });
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleBook = async (ev: EventItem) => {
    setBusyId(ev.id);
    setFeedback(null);
    try {
      const booking = await api.bookEvent(ev.id);
      setFeedback({
        type: 'success',
        text: `Seat confirmed for "${ev.title}". Reference code: ${booking.bookingCode}`,
      });
      await loadEvents();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Booking failed' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (ev: EventItem) => {
    if (!ev.currentUserBookingId) return;
    setBusyId(ev.id);
    setFeedback(null);
    try {
      await api.cancelBooking(ev.currentUserBookingId);
      setFeedback({ type: 'success', text: `Cancelled your registration for "${ev.title}".` });
      await loadEvents();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Cancellation failed' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Published Events</h1>
          <p className="page-subtitle">Browse upcoming corporate events, check live seat availability, and reserve your spot.</p>
        </div>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      <div className="toolbar">
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Search by title, venue, or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select className="select" style={{ width: 'auto', minWidth: 160 }} value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading published events...</p>
      ) : events.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
          No published events match your filter.
        </div>
      ) : (
        <div className="grid-cards">
          {events.map((ev) => {
            const now = new Date();
            const isPast = new Date(ev.endDateTime) < now;
            const deadlinePassed = ev.registrationDeadline ? new Date(ev.registrationDeadline) < now : false;
            const isFull = ev.availableSeats === 0;

            return (
              <article key={ev.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflow: 'hidden' }}>
                {ev.bannerUrl && (
                  <img
                    src={ev.bannerUrl}
                    alt={ev.title}
                    style={{
                      width: 'calc(100% + 40px)',
                      margin: '-20px -20px 0',
                      height: 140,
                      objectFit: 'cover',
                      borderBottom: '1px solid var(--border-light)',
                    }}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-neutral">{ev.category}</span>
                  {ev.isCurrentUserRegistered ? (
                    <span className="badge badge-published">
                      <CheckCircle2 size={12} style={{ marginRight: 4 }} />
                      Registered
                    </span>
                  ) : (
                    <StatusBadge status={isPast ? 'Completed' : ev.status} />
                  )}
                </div>

                <div>
                  <h3 style={{ fontSize: 19, lineHeight: 1.25 }}>{ev.title}</h3>
                  <p style={{ color: 'var(--ink-secondary)', fontSize: 14, margin: '8px 0 0' }}>
                    {ev.description || 'No description provided.'}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--ink-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={15} color="var(--accent)" />
                    <span>
                      {new Date(ev.startDateTime).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      ·{' '}
                      {new Date(ev.startDateTime).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={15} color="var(--accent)" />
                    <span>{ev.venue}</span>
                  </div>
                  {ev.registrationDeadline && (
                    <div style={{ fontSize: 12, color: deadlinePassed ? 'var(--danger)' : 'var(--ink-muted)' }}>
                      Register by: {new Date(ev.registrationDeadline).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <CapacityBar confirmed={ev.confirmedCount} capacity={ev.capacity} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>By {ev.createdByName}</span>

                  {ev.isCurrentUserRegistered ? (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      disabled={busyId === ev.id || isPast}
                      onClick={() => handleCancel(ev)}
                    >
                      {busyId === ev.id ? 'Updating...' : 'Cancel Booking'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === ev.id || isFull || isPast || deadlinePassed}
                      onClick={() => handleBook(ev)}
                    >
                      {isPast
                        ? 'Ended'
                        : deadlinePassed
                          ? 'Deadline Passed'
                          : isFull
                            ? 'Event Full'
                            : busyId === ev.id
                              ? 'Booking...'
                              : 'Register Seat'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
