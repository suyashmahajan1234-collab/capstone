import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { RoleBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import type { UserRole, UserSummary } from '../types';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('EventOrganiser');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (u: UserSummary, nextRole: UserRole) => {
    setFeedback(null);
    try {
      await api.updateUserRole(u.id, nextRole);
      setFeedback({ type: 'success', text: `Updated ${u.fullName}'s role to ${nextRole}.` });
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update role' });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.createUser({ fullName, email, password, role, department });
      setFeedback({ type: 'success', text: `Created account for ${fullName} (${role}).` });
      setFullName('');
      setEmail('');
      setPassword('');
      setDepartment('');
      setShowForm(false);
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to create user' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Roles & Access</h1>
          <p className="page-subtitle">Provision Event Organisers and manage role permissions across XYZ Events.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          <UserPlus size={16} />
          {showForm ? 'Close Form' : 'Add User'}
        </button>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form className="card" style={{ marginBottom: 22 }} onSubmit={handleCreateUser}>
          <h3 style={{ fontSize: 17, marginBottom: 14 }}>Create New Staff / Organiser Account</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Temporary Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input className="input" value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="select" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                <option value="Participant">Participant</option>
                <option value="EventOrganiser">Event Organiser</option>
                <option value="SuperAdmin">Super Admin</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="submit" className="btn btn-primary">
              Create Account
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading user directory...</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Department</th>
                <th>Current Role</th>
                <th>Change Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{u.email}</div>
                  </td>
                  <td>{u.department}</td>
                  <td>
                    <RoleBadge role={u.role} />
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ width: 'auto', minWidth: 165 }}
                      value={u.role}
                      disabled={u.id === currentUser?.id}
                      onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                    >
                      <option value="Participant">Participant</option>
                      <option value="EventOrganiser">Event Organiser</option>
                      <option value="SuperAdmin">Super Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
