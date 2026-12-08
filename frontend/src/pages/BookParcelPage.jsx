import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let isMounted = true;
    const controller = new AbortController();

    async function fetchHubs() {
      setHubsLoading(true);
      setHubsError('');
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/hubs`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to load hubs');
        }

        const data = await response.json();
        const list = Array.isArray(data) ? data : data.hubs || data.data || [];
        if (isMounted) {
          setHubs(list);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (isMounted) {
          setHubsError(
            'Unable to load origin hubs. Ensure the Express backend is running (GET /api/v1/hubs).'
          );
          setHubs([]);
        }
      } finally {
        if (isMounted) {
          setHubsLoading(false);
        }
      }
    }

    fetchHubs();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [token, logout, navigate]);

  // Calculate estimated charge during render directly from current inputs
  const parsedWeight = Number.parseFloat(weightKg);
  const hasValidWeight = Number.isFinite(parsedWeight) && parsedWeight > 0;
  const baseCharge = hasValidWeight ? 50 + 20 * parsedWeight : 0;
  const estimatedCharge = hasValidWeight
    ? serviceType === 'express'
      ? Math.round(baseCharge * 1.5)
      : Math.round(baseCharge)
    : null;

  const validate = () => {
    const errors = {};
    const trimmedHubId = originHubId.trim();

    if (!trimmedHubId) {
      errors.originHubId = 'Please select an origin hub.';
    } else if (
      hubs.length > 0 &&
      !hubs.some((hub) => (hub._id || hub.id) === trimmedHubId)
    ) {
      errors.originHubId = 'Selected origin hub is invalid.';
    }

    if (!destinationCity.trim()) {
      errors.destinationCity = 'Destination city is required.';
    }

    if (!weightKg.trim()) {
      errors.weightKg = 'Weight is required.';
    } else if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      errors.weightKg = 'Weight must be a positive number greater than 0.';
    }

    if (serviceType !== 'standard' && serviceType !== 'express') {
      errors.serviceType = 'Select standard or express service.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const formatServerError = (data) => {
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors
        .map((item) => item.message || item.msg || String(item))
        .join(' ');
    }
    return (
      data?.message ||
      data?.error ||
      'Unable to book parcel. Please check your inputs and try again.'
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setBookingResult(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: originHubId.trim(),
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSubmitError(formatServerError(data));
        return;
      }

      const parcel = data.parcel || data.data || data;
      const trackingId = parcel.trackingId || data.trackingId;

      if (!trackingId) {
        setSubmitError(
          'Booking succeeded, but the server did not return a tracking ID.'
        );
        return;
      }

      setBookingResult({
        trackingId,
        charge: parcel.charge,
      });

      setOriginHubId('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
      setFieldErrors({});
    } catch {
      setSubmitError(
        'Unable to reach the booking server. Ensure the Express backend is running.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="muted-text">
          Enter shipment details to estimate the tariff and book your parcel.
        </p>
      </div>

      <div className="book-layout">
        <div className="card">
          {bookingResult && (
            <div className="alert alert-success" role="status">
              <strong>Parcel booked successfully!</strong> Tracking ID:{' '}
              <code className="tracking-code">{bookingResult.trackingId}</code>
              {bookingResult.charge !== undefined &&
              bookingResult.charge !== null
                ? ` — Final Charge: ₹${bookingResult.charge}`
                : ''}
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          {hubsError && (
            <div className="alert alert-error" role="alert">
              {hubsError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="form-stack">
            <div className="form-group">
              <label htmlFor="origin-hub">Origin Hub</label>
              <select
                id="origin-hub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                aria-invalid={Boolean(fieldErrors.originHubId)}
              >
                <option value="">
                  {hubsLoading
                    ? 'Loading origin hubs…'
                    : '-- Select Origin Hub --'}
                </option>
                {hubs.map((hub) => {
                  const id = hub._id || hub.id;
                  const label = hub.city
                    ? `${hub.name} (${hub.city})`
                    : hub.name || id;
                  return (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  );
                })}
              </select>
              {fieldErrors.originHubId && (
                <span className="field-error">{fieldErrors.originHubId}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="destination-city">Destination City</label>
              <input
                id="destination-city"
                type="text"
                placeholder="e.g., Mumbai"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                aria-invalid={Boolean(fieldErrors.destinationCity)}
              />
              {fieldErrors.destinationCity && (
                <span className="field-error">
                  {fieldErrors.destinationCity}
                </span>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weight-kg">Weight (kg)</label>
                <input
                  id="weight-kg"
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="e.g., 2"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.weightKg)}
                />
                {fieldErrors.weightKg && (
                  <span className="field-error">{fieldErrors.weightKg}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="service-type">Service Type</label>
                <select
                  id="service-type"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.serviceType)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5×)</option>
                </select>
                {fieldErrors.serviceType && (
                  <span className="field-error">{fieldErrors.serviceType}</span>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || hubsLoading}
            >
              {isSubmitting ? 'Booking Parcel…' : 'Confirm Booking'}
            </button>
          </form>
        </div>

        <aside className="card estimate-card" aria-live="polite">
          <h2>Estimated Charge</h2>
          <div className="estimate-amount">
            {estimatedCharge !== null ? `₹${estimatedCharge}` : '₹—'}
          </div>
          <p className="muted-text estimate-formula">
            Base rate: ₹50 + ₹20 × weight (kg)
            {serviceType === 'express'
              ? ' × 1.5 (Express, rounded to nearest rupee)'
              : ' (Standard)'}
          </p>
          <p className="muted-text estimate-formula">
            Final charge is verified and computed on the server upon booking.
          </p>
        </aside>
      </div>
    </section>
  );
}
