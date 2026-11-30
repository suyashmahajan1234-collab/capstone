import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('Participant');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password, department, role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="auth-shell">
      <section className="auth-editorial">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span className="brand-square">XYZ</span>
            <span style={{ letterSpacing: '0.09em', fontSize: 12, textTransform: 'uppercase', color: '#c8c0b0' }}>
              XYZ Events Pvt Ltd
            </span>
          </div>
          <h1 style={{ marginTop: 48 }}>
            Structured event operations, without the spreadsheet chaos.
          </h1>
          <p style={{ color: '#c8c0b0', maxWidth: 460, marginTop: 20, fontSize: 16 }}>
            Centralized registrations, strict seat capacity control, role-based access, and instant attendance
            reporting for every corporate summit, workshop, and townhall.
          </p>
        </div>

        <div
          style={{
            borderTop: '1px solid #35312a',
            paddingTop: 20,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
            fontSize: 13,
            color: '#c8c0b0',
          }}
        >
          <div>
            <div style={{ color: '#f5f2eb', fontWeight: 600 }}>Zero Duplicates</div>
            <div>Enforced per-participant booking locks</div>
          </div>
          <div>
            <div style={{ color: '#f5f2eb', fontWeight: 600 }}>Live Capacity</div>
            <div>Atomic seat tracking & instant release</div>
          </div>
          <div>
            <div style={{ color: '#f5f2eb', fontWeight: 600 }}>Role Security</div>
            <div>JWT auth for Admin, Organiser & Staff</div>
          </div>
        </div>
      </section>

      <section className="auth-form-pane">
        <div className="auth-box">
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            <button
              type="button"
              className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <h2 className="serif-title" style={{ fontSize: 32, marginBottom: 6 }}>
            {mode === 'login' ? 'Welcome back' : 'Create Account'}
          </h2>
          <p style={{ color: 'var(--ink-secondary)', marginTop: 0, marginBottom: 20, fontSize: 14 }}>
            {mode === 'login'
              ? 'Sign in with your XYZ Events credentials.'
              : 'Register a new account and choose your role.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="input"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      className="input"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Operations"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select
                      className="select"
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                    >
                      <option value="Participant">Participant</option>
                      <option value="EventOrganiser">Event Organiser</option>
                      <option value="SuperAdmin">Super Admin</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Work Email</label>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@xyzevents.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 6 }}
              disabled={submitting}
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div
              style={{
                marginTop: 26,
                padding: 14,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--ink-muted)',
                  fontWeight: 600,
                  marginBottom: 10,
                }}
              >
                Quick Demo Accounts
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo('admin@xyzevents.com', 'Admin@123')}
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo('organiser@xyzevents.com', 'Organiser@123')}
                >
                  Event Organiser
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo('participant@xyzevents.com', 'Participant@123')}
                >
                  Participant
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
