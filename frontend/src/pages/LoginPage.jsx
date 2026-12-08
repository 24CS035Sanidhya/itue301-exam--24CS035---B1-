import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setApiError(
          data.message || 'Login failed. Please check your email and password.'
        );
        return;
      }

      if (!data.token) {
        setApiError('Authentication response did not include a token.');
        return;
      }

      const resolvedRole = data.role || data.customer?.role || 'customer';
      login({
        customer: data.customer || data.user || { email: email.trim() },
        token: data.token,
        role: resolvedRole,
      });

      navigate(resolvedRole === 'agent' ? '/agent' : '/my-parcels', {
        replace: true,
      });
    } catch {
      setApiError(
        'Unable to reach the authentication server. Start the Express backend to sign in.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page-section auth-page">
      <div className="card auth-card">
        <div className="card-header">
          <h1>Sign in to SwiftParcel</h1>
          <p className="muted-text">
            Manage parcel bookings, live tracking, and dispatch operations.
          </p>
        </div>

        {token && (
          <div className="alert alert-info" role="status">
            You are currently signed in{role ? ` as ${role}` : ''}.{' '}
            <button
              type="button"
              className="btn-link"
              onClick={() =>
                navigate(role === 'agent' ? '/agent' : '/my-parcels')
              }
            >
              Go to dashboard
            </button>
          </div>
        )}

        {apiError && (
          <div className="alert alert-error" role="alert">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? 'login-email-error' : undefined
              }
            />
            {fieldErrors.email && (
              <span id="login-email-error" className="field-error">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? 'login-password-error' : undefined
              }
            />
            {fieldErrors.password && (
              <span id="login-password-error" className="field-error">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  );
}
