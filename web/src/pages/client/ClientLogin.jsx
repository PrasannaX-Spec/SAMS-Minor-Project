import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { extractApiError } from '../../utils/validators';

const ClientLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please enter username and password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await login({ username, password });
      if (data.user?.role !== 'CLIENT') {
        setError('Access denied: You must be a registered Client account to access this portal.');
        return;
      }
      navigate('/client/dashboard');
    } catch (err) {
      setError(extractApiError(err, 'Invalid credentials. Please verify your client login.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h1 className="auth-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Building2 size={22} /> Client Portal
        </h1>
        <p className="auth-subtitle">Facility & Site Security Monitoring</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Client Portal Username / Email</label>
          <input
            type="text"
            className="form-control"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="client@company.com"
            required
            autoFocus
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Logging In...' : 'Sign In to Client Portal'}
        </button>
      </form>

      <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.85rem' }}>
        <span style={{ color: 'var(--text-muted)' }}>Security Agency Staff? </span>
        <Link to="/admin/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
          Go to Admin Portal
        </Link>
      </div>
    </div>
  );
};

export default ClientLogin;
