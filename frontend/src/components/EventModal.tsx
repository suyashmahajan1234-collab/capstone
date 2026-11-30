import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { EventItem, EventStatus } from '../types';

export interface EventFormPayload {
  title: string;
  description: string;
  category: string;
  venue: string;
  startDateTime: string;
  endDateTime: string;
  registrationDeadline: string;
  bannerUrl?: string;
  capacity: number;
  status: EventStatus;
}

interface EventModalProps {
  open: boolean;
  initial?: EventItem | null;
  onClose: () => void;
  onSave: (payload: EventFormPayload) => Promise<void>;
}

const CATEGORIES = ['Summit', 'Workshop', 'Networking', 'Training', 'Townhall', 'Corporate'];

function toLocalInputValue(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventModal({ open, initial, onClose, onSave }: EventModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Corporate');
  const [venue, setVenue] = useState('');
  const [startDateTime, setStartDateTime] = useState('');
  const [endDateTime, setEndDateTime] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [status, setStatus] = useState<EventStatus>('Draft');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initial) {
      setTitle(initial.title);
      setDescription(initial.description);
      setCategory(initial.category);
      setVenue(initial.venue);
      setStartDateTime(toLocalInputValue(initial.startDateTime));
      setEndDateTime(toLocalInputValue(initial.endDateTime));
      setRegistrationDeadline(toLocalInputValue(initial.registrationDeadline ?? initial.startDateTime));
      setBannerUrl(initial.bannerUrl || '');
      setCapacity(initial.capacity);
      setStatus(initial.status);
    } else {
      const start = new Date(Date.now() + 86400000 * 5);
      start.setHours(10, 0, 0, 0);
      const end = new Date(start.getTime() + 3600000 * 4);
      const deadline = new Date(start.getTime() - 86400000);
      setTitle('');
      setDescription('');
      setCategory('Corporate');
      setVenue('');
      setStartDateTime(toLocalInputValue(start.toISOString()));
      setEndDateTime(toLocalInputValue(end.toISOString()));
      setRegistrationDeadline(toLocalInputValue(deadline.toISOString()));
      setBannerUrl('');
      setCapacity(30);
      setStatus('Draft');
    }
  }, [open, initial]);

  if (!open) return null;

  const validate = (): string | null => {
    if (!title.trim()) return 'Event title is required.';
    if (!description.trim()) return 'Event description is required.';
    if (!venue.trim()) return 'Venue or location is required.';
    if (!startDateTime || !endDateTime || !registrationDeadline) {
      return 'Start date, end date, and registration deadline are required.';
    }

    const now = new Date();
    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    const deadline = new Date(registrationDeadline);

    if (!initial && start <= now) {
      return 'Event start date and time must be in the future.';
    }
    if (end <= start) {
      return 'End date and time must be after the start date and time.';
    }
    if (!initial && deadline <= now) {
      return 'Registration deadline must be in the future.';
    }
    if (deadline > start) {
      return 'Registration deadline cannot be after the event start date and time.';
    }
    if (capacity < 1) {
      return 'Total seat capacity must be at least 1.';
    }
    if (initial && capacity < initial.confirmedCount) {
      return `Capacity cannot be reduced below the ${initial.confirmedCount} confirmed bookings.`;
    }
    return null;
  };

  const submitWithStatus = async (targetStatus: EventStatus) => {
    setError('');
    const validationErr = validate();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        category,
        venue: venue.trim(),
        startDateTime: new Date(startDateTime).toISOString(),
        endDateTime: new Date(endDateTime).toISOString(),
        registrationDeadline: new Date(registrationDeadline).toISOString(),
        bannerUrl: bannerUrl.trim(),
        capacity: Number(capacity),
        status: targetStatus,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithStatus(status);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 className="serif-title" style={{ fontSize: 28 }}>
            {initial ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Event Title</label>
            <input
              className="input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q4 Engineering All-Hands"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Total Seat Capacity</label>
              <input
                type="number"
                min={initial ? Math.max(1, initial.confirmedCount) : 1}
                max={100000}
                className="input"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value as EventStatus)}>
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {initial && (
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: -8, marginBottom: 12 }}>
              Confirmed bookings: <strong className="mono">{initial.confirmedCount}</strong> (capacity cannot be reduced below this).
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Venue / Location</label>
            <input
              className="input"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Main Auditorium, Bengaluru"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Start Date & Time</label>
              <input
                type="datetime-local"
                className="input"
                required
                value={startDateTime}
                onChange={(e) => setStartDateTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date & Time</label>
              <input
                type="datetime-local"
                className="input"
                required
                value={endDateTime}
                onChange={(e) => setEndDateTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Registration Deadline</label>
              <input
                type="datetime-local"
                className="input"
                required
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Event Banner Image URL (optional)</label>
            <input
              type="url"
              className="input"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
            />
            {bannerUrl.trim() && (
              <img
                src={bannerUrl}
                alt="Banner preview"
                style={{
                  marginTop: 8,
                  width: '100%',
                  height: 120,
                  objectFit: 'cover',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="textarea"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Agenda, speaker details, or participant instructions..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            {!initial && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => submitWithStatus('Draft')}
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => submitWithStatus('Published')}
                >
                  {saving ? 'Saving...' : 'Save & Publish'}
                </button>
              </>
            )}
            {initial && (
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
