# XYZ Events Pvt Ltd — Event Management System

Full-stack Event Management System built with **React + TypeScript + Vite** (frontend) and **ASP.NET Core 8 Web API + Entity Framework Core + SQLite** (backend).

## Key Features
- **JWT Authentication & Role-Based Access Control**:
  - `SuperAdmin`: Full event management, user/role provisioning, system-wide reports & CSV export.
  - `EventOrganiser`: Create, edit, publish/unpublish events, view participant rosters, and export reports for their events.
  - `Participant`: Browse published events, register for seats, view booking history, and cancel bookings.
- **Duplicate & Capacity Protection**:
  - Filtered unique index in SQLite (`(EventId, UserId)` where `Status = Confirmed`) prevents duplicate active registrations at the RDBMS level.
  - Transactional capacity check ensures confirmed bookings never exceed `Event.Capacity`.
- **Reports & CSV Export**:
  - Live KPIs, seat utilization chart, event-wise capacity breakdown, and one-click CSV download.

## Demo Accounts (Seeded on First Run)
| Role | Email | Password |
| :--- | :--- | :--- |
| Super Admin | `admin@xyzevents.com` | `Admin@123` |
| Event Organiser | `organiser@xyzevents.com` | `Organiser@123` |
| Participant | `participant@xyzevents.com` | `Participant@123` |

## Running Locally

### 1. Backend (.NET 8 Web API)
```bash
cd backend
dotnet restore
dotnet run
```
The API listens on `http://localhost:5080` and creates/seeds `backend/xyzevents.db` automatically.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:5080`.
