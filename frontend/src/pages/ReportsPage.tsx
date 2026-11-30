import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { BookingItem, ReportsResponse } from '../types';

export function ReportsPage() {
  const [report, setReport] = useState<ReportsResponse | null>(null);
  const [participants, setParticipants] = useState<BookingItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [view, setView] = useState<'events' | 'participants'>('events');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getReports(), api.getAllParticipants()])
      .then(([rep, parts]) => {
        setReport(rep);
        setParticipants(parts);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load reports'))
      .finally(() => setLoading(false));
  }, []);

  const handleExportEvents = async () => {
    try {
      await api.exportReportCsv();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed');
    }
  };

  const handleExportParticipants = async () => {
    try {
      await api.exportParticipantsCsv();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Participant CSV export failed');
    }
  };

  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Generating report...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!report) return null;

  const { summary, events } = report;
  const filteredParticipants =
    selectedEventId === 'all'
      ? participants
      : participants.filter((p) => String(p.eventId) === selectedEventId);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Capacity Dashboard</h1>
          <p className="page-subtitle">
            Event capacity, organiser details, participant registrations, and CSV exports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExportParticipants}>
            <Download size={16} />
            Export Participants CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportEvents}>
            <Download size={16} />
            Export Events CSV
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Events</div>
          <div className="kpi-value">{summary.totalEvents}</div>
          <div className="kpi-foot">
            {summary.publishedEvents} published · {summary.draftEvents} draft · {summary.completedEvents} completed
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Confirmed Bookings</div>
          <div className="kpi-value">{summary.totalConfirmedBookings}</div>
          <div className="kpi-foot">{summary.totalCancelledBookings} cancelled</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Overall Utilization</div>
          <div className="kpi-value">{summary.overallUtilizationPercent}%</div>
          <div className="kpi-foot">
            {summary.totalConfirmedBookings} of {summary.totalCapacity} active seats
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Registered Accounts</div>
          <div className="kpi-value">{summary.totalUsers}</div>
          <div className="kpi-foot">{summary.upcomingPublishedEvents} upcoming published</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
        <button
          type="button"
          className={`btn ${view === 'events' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setView('events')}
        >
          Event & Organiser Report ({events.length})
        </button>
        <button
          type="button"
          className={`btn ${view === 'participants' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setView('participants')}
        >
          Participant Details ({participants.length})
        </button>
      </div>

      {view === 'events' ? (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 17, marginBottom: 16 }}>Seat Utilization by Event</h3>
            {events.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No event data to chart.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {events.map((row) => (
                  <div key={row.eventId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                      <span style={{ fontWeight: 500 }}>{row.title}</span>
                      <span className="mono" style={{ color: 'var(--ink-secondary)' }}>
                        {row.confirmedBookings}/{row.capacity} ({row.utilizationPercent}%)
                      </span>
                    </div>
                    <div className="cap-track" style={{ height: 10 }}>
                      <div
                        className="cap-fill"
                        style={{
                          width: `${Math.min(100, row.utilizationPercent)}%`,
                          backgroundColor:
                            row.utilizationPercent >= 90
                              ? 'var(--accent)'
                              : row.utilizationPercent >= 50
                                ? 'var(--success)'
                                : 'var(--warning)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Organiser Details</th>
                  <th>Status</th>
                  <th>Capacity</th>
                  <th>Confirmed</th>
                  <th>Cancelled</th>
                  <th>Available</th>
                  <th>Utilization</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {events.map((row) => (
                  <tr key={row.eventId}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {row.category} · {new Date(row.startDateTime).toLocaleDateString()} · {row.venue}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{row.organiserName}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {row.organiserEmail} · {row.organiserDepartment}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="mono">{row.capacity}</td>
                    <td className="mono" style={{ color: 'var(--success)', fontWeight: 600 }}>
                      {row.confirmedBookings}
                    </td>
                    <td className="mono" style={{ color: 'var(--ink-muted)' }}>
                      {row.cancelledBookings}
                    </td>
                    <td className="mono">{row.availableSeats}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {row.utilizationPercent}%
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSelectedEventId(String(row.eventId));
                          setView('participants');
                        }}
                      >
                        Participants
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div>
          <div className="toolbar">
            <select
              className="select"
              style={{ width: 'auto', minWidth: 260 }}
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="all">All Events ({participants.length} bookings)</option>
              {events.map((ev) => (
                <option key={ev.eventId} value={String(ev.eventId)}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booking Code</th>
                  <th>Participant Details</th>
                  <th>Department</th>
                  <th>Event</th>
                  <th>Status</th>
                  <th>Booked On</th>
                </tr>
              </thead>
              <tbody>
                {filteredParticipants.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 28 }}>
                      No participant bookings found for this selection.
                    </td>
                  </tr>
                ) : (
                  filteredParticipants.map((p) => (
                    <tr key={p.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {p.bookingCode}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.participantName}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{p.participantEmail}</div>
                      </td>
                      <td>{p.participantDepartment}</td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{p.eventTitle}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {new Date(p.eventStartDateTime).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                        {new Date(p.bookedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
