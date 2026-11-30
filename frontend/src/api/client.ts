import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventStatus,
  ReportsResponse,
  UserRole,
  UserSummary,
} from '../types';

const TOKEN_KEY = 'xyz_events_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.message) message = data.message;
      else if (data?.title) message = data.title;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName: string, email: string, password: string, department: string, role: UserRole = 'Participant') =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password, department, role }),
    }),

  me: () => request<UserSummary>('/auth/me'),

  getEvents: (params?: { search?: string; category?: string; status?: string; manageOnly?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.manageOnly) qs.set('manageOnly', 'true');
    const query = qs.toString();
    return request<EventItem[]>(`/events${query ? `?${query}` : ''}`);
  },

  createEvent: (payload: {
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
  }) =>
    request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (
    id: number,
    payload: {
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
  ) =>
    request<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateEventStatus: (id: number, status: EventStatus) =>
    request<EventItem>(`/events/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(status),
    }),

  deleteEvent: (id: number) =>
    request<void>(`/events/${id}`, {
      method: 'DELETE',
    }),

  bookEvent: (eventId: number, notes?: string) =>
    request<BookingItem>('/bookings', {
      method: 'POST',
      body: JSON.stringify({ eventId, notes }),
    }),

  getMyBookings: () => request<BookingItem[]>('/bookings/my'),

  getEventRoster: (eventId: number) => request<BookingItem[]>(`/bookings/event/${eventId}`),

  cancelBooking: (bookingId: number) =>
    request<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),

  getReports: () => request<ReportsResponse>('/reports/dashboard'),

  getAllParticipants: (eventId?: number) =>
    request<BookingItem[]>(`/reports/participants${eventId ? `?eventId=${eventId}` : ''}`),

  exportReportCsv: async () => {
    const token = getStoredToken();
    const res = await fetch('/api/reports/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xyz-events-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  exportParticipantsCsv: async () => {
    const token = getStoredToken();
    const res = await fetch('/api/reports/export-participants', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export participant CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xyz-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  getUsers: () => request<UserSummary[]>('/users'),

  createUser: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
  }) =>
    request<UserSummary>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUserRole: (id: number, role: UserRole) =>
    request<UserSummary>(`/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
};
