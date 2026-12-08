import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function BookParcelPage() {
  const { token } = useAuth();

  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [createdTrackingId, setCreatedTrackingId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (!originHub.trim()) {
      errors.originHub = 'Origin hub is required.';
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setCreatedTrackingId('');

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHub: originHub.trim(),
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSubmitError(
          data.message || 'Unable to book parcel. Please try again.'
        );
        return;
      }

      const trackingId =
        data.trackingId || data.parcel?.trackingId || data.data?.trackingId;

      if (trackingId) {
        setCreatedTrackingId(trackingId);
      } else {
        setSubmitError('Parcel submitted, but no tracking ID was returned.');
        return;
      }

      setOriginHub('');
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
          Enter shipment details to calculate the tariff and generate a tracking
          ID.
        </p>
      </div>

      <div className="book-layout">
        <div className="card">
          {createdTrackingId && (
            <div className="alert alert-success" role="status">
              <strong>Parcel booked successfully!</strong> Your tracking ID is{' '}
              <code className="tracking-code">{createdTrackingId}</code>.
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="form-stack">
            <div className="form-group">
              <label htmlFor="origin-hub">Origin Hub</label>
              <input
                id="origin-hub"
                type="text"
                placeholder="e.g., Ahmedabad Hub"
                value={originHub}
                onChange={(e) => setOriginHub(e.target.value)}
                aria-invalid={Boolean(fieldErrors.originHub)}
              />
              {fieldErrors.originHub && (
                <span className="field-error">{fieldErrors.originHub}</span>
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
              disabled={isSubmitting}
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
        </aside>
      </div>
    </section>
  );
}
