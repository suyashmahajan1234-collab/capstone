import { useCallback, useEffect, useState } from 'react';
import { Ban, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { api } from '../api/client';
import { EventModal, type EventFormPayload } from '../components/EventModal';
import { RosterModal } from '../components/RosterModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import type { EventItem, EventStatus } from '../types';

export function ManageEventsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SuperAdmin';
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [rosterEvent, setRosterEvent] = useState<EventItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getEvents({ manageOnly: true });
      setEvents(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load events' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSave = async (payload: EventFormPayload) => {
    if (editing) {
      await api.updateEvent(editing.id, payload);
      setFeedback({ type: 'success', text: `Updated "${payload.title}".` });
    } else {
      await api.createEvent(payload);
      setFeedback({ type: 'success', text: `Created "${payload.title}" (${payload.status}).` });
    }
    await loadEvents();
  };

  const handleQuickStatus = async (ev: EventItem, nextStatus: EventStatus) => {
    if (nextStatus === 'Cancelled' && !window.confirm(`Cancel "${ev.title}"? Participants will no longer be able to register.`)) {
      return;
    }
    try {
      await api.updateEventStatus(ev.id, nextStatus);
      setFeedback({ type: 'success', text: `"${ev.title}" marked as ${nextStatus}.` });
      await loadEvents();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update status' });
    }
  };

  const handleDelete = async (ev: EventItem) => {
    if (!window.confirm(`Delete "${ev.title}" and all its booking records?`)) return;
    try {
      await api.deleteEvent(ev.id);
      setFeedback({ type: 'success', text: `Deleted "${ev.title}".` });
      await loadEvents();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to delete event' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isSuperAdmin ? 'All Events & Capacity Control' : 'Manage My Events'}</h1>
          <p className="page-subtitle">
            {isSuperAdmin
              ? 'Oversee all events, adjust seat capacities, inspect organiser details, and view participant rosters.'
              : 'Create, edit, publish, unpublish, or cancel your events and track registration statistics.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus size={17} />
          Create Event
        </button>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading events...</p>
      ) : events.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
          No events found. Click "Create Event" to schedule your first event.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event & Organiser</th>
                <th>Schedule, Deadline & Venue</th>
                <th>Registration Stats</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{ev.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {ev.category} · {ev.createdByName}
                      {ev.createdByEmail ? ` (${ev.createdByEmail})` : ''}
                    </div>
                  </td>
                  <td>
                    <div>{new Date(ev.startDateTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                    {ev.registrationDeadline && (
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        Deadline: {new Date(ev.registrationDeadline).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    )}
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ev.venue}</div>
                  </td>
                  <td>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {ev.confirmedCount} / {ev.capacity} seats
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {ev.availableSeats} open · {ev.cancelledCount} cancelled
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={ev.status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {ev.status === 'Draft' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleQuickStatus(ev, 'Published')}
                        >
                          Publish
                        </button>
                      )}
                      {ev.status === 'Published' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleQuickStatus(ev, 'Draft')}
                        >
                          Unpublish
                        </button>
                      )}
                      {(ev.status === 'Draft' || ev.status === 'Published') && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          title="Cancel Event"
                          onClick={() => handleQuickStatus(ev, 'Cancelled')}
                        >
                          <Ban size={13} />
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Participant Roster"
                        onClick={() => setRosterEvent(ev)}
                      >
                        <Users size={14} />
                        Roster ({ev.confirmedCount})
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Edit Event & Capacity"
                        onClick={() => {
                          setEditing(ev);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        title="Delete"
                        onClick={() => handleDelete(ev)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      <RosterModal
        event={rosterEvent}
        onClose={() => setRosterEvent(null)}
        onChanged={loadEvents}
      />
    </div>
  );
}
