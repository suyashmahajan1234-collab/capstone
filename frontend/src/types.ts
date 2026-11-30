export type UserRole = 'Participant' | 'EventOrganiser' | 'SuperAdmin';
export type EventStatus = 'Draft' | 'Published' | 'Cancelled' | 'Completed';
export type BookingStatus = 'Confirmed' | 'Cancelled';

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserSummary;
}

export interface EventItem {
  id: number;
  title: string;
  description: string;
  category: string;
  venue: string;
  startDateTime: string;
  endDateTime: string;
  registrationDeadline: string | null;
  bannerUrl: string;
  capacity: number;
  confirmedCount: number;
  cancelledCount: number;
  availableSeats: number;
  status: EventStatus;
  createdByUserId: number;
  createdByName: string;
  createdByEmail: string;
  createdByDepartment: string;
  createdAt: string;
  updatedAt: string;
  isCurrentUserRegistered: boolean;
  currentUserBookingId: number | null;
}

export interface BookingItem {
  id: number;
  bookingCode: string;
  eventId: number;
  eventTitle: string;
  eventCategory: string;
  eventVenue: string;
  eventStartDateTime: string;
  eventEndDateTime: string;
  eventStatus: EventStatus;
  userId: number;
  participantName: string;
  participantEmail: string;
  participantDepartment: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  notes: string;
}

export interface DashboardSummary {
  totalEvents: number;
  publishedEvents: number;
  draftEvents: number;
  cancelledEvents: number;
  completedEvents: number;
  upcomingPublishedEvents: number;
  totalCapacity: number;
  totalConfirmedBookings: number;
  totalCancelledBookings: number;
  overallUtilizationPercent: number;
  totalUsers: number;
}

export interface EventReportRow {
  eventId: number;
  title: string;
  category: string;
  venue: string;
  startDateTime: string;
  registrationDeadline: string | null;
  status: EventStatus;
  organiserId: number;
  organiserName: string;
  organiserEmail: string;
  organiserDepartment: string;
  capacity: number;
  confirmedBookings: number;
  cancelledBookings: number;
  availableSeats: number;
  utilizationPercent: number;
}

export interface ReportsResponse {
  summary: DashboardSummary;
  events: EventReportRow[];
}
