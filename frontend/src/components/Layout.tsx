import React from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  LogOut,
  Settings2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './StatusBadge';

export type NavTab = 'events' | 'bookings' | 'manage' | 'reports' | 'users';

export function Layout({
  activeTab,
  onSelectTab,
  children,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const isManager = user.role === 'SuperAdmin' || user.role === 'EventOrganiser';
  const isSuperAdmin = user.role === 'SuperAdmin';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">
            <div className="brand-square">XYZ</div>
            <div className="brand-name">XYZ Events</div>
          </div>
          <div className="brand-sub">Registration & Operations</div>
        </div>

        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item ${activeTab === 'events' ? 'active' : ''}`}
            onClick={() => onSelectTab('events')}
          >
            <CalendarDays size={18} />
            Browse Events
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => onSelectTab('bookings')}
          >
            <ClipboardList size={18} />
            My Bookings
          </button>

          {isManager && (
            <>
              <button
                type="button"
                className={`nav-item ${activeTab === 'manage' ? 'active' : ''}`}
                onClick={() => onSelectTab('manage')}
              >
                <Settings2 size={18} />
                Manage Events
              </button>

              <button
                type="button"
                className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
                onClick={() => onSelectTab('reports')}
              >
                <BarChart3 size={18} />
                Reports & Capacity
              </button>
            </>
          )}

          {isSuperAdmin && (
            <button
              type="button"
              className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => onSelectTab('users')}
            >
              <Users size={18} />
              User Roles
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-pill-name">{user.fullName}</div>
            <div className="user-pill-meta">{user.department}</div>
            <div style={{ marginTop: 8 }}>
              <RoleBadge role={user.role} />
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}
