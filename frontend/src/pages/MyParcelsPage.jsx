import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'booked', label: 'Booked' },
  { value: 'in-transit', label: 'In Transit' },
  { value: 'out-for-delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyParcelsPage() {
  const { token } = useAuth();

  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const fetchParcels = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/parcels/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || 'Failed to load parcels.');
        setParcels([]);
        return;
      }

      const list = Array.isArray(data) ? data : data.parcels || [];
      setParcels(list);
    } catch {
      setError(
        'Unable to reach the parcel service. Connect the Express backend to load your shipments.'
      );
      setParcels([]);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchParcels();
    }
  }, [token, fetchParcels]);

  const handleCancelParcel = async (trackingId) => {
    setActionMessage('');
    setError('');
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/parcels/${encodeURIComponent(trackingId)}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || `Could not cancel parcel ${trackingId}.`);
        return;
      }

      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId
            ? { ...parcel, status: 'cancelled' }
            : parcel
        )
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);
    } catch {
      setError('Unable to reach the server to cancel this parcel.');
    }
  };

  const filteredParcels =
    statusFilter === 'all'
      ? parcels
      : parcels.filter(
          (parcel) => parcel.status?.toLowerCase() === statusFilter
        );

  return (
    <section className="page-section">
      <div className="page-header page-header-row">
        <div>
          <h1>My Parcels</h1>
          <p className="muted-text">
            Track active shipments, filter by status, or cancel booked orders.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="status-filter" className="filter-label">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {isLoading ? (
        <div className="state-box" role="status">
          Loading your parcels…
        </div>
      ) : error ? (
        <div className="state-box state-box-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={fetchParcels}
          >
            Retry
          </button>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="state-box">
          <p className="empty-title">No parcels found</p>
          <p className="muted-text">
            {statusFilter === 'all'
              ? 'You have not booked any parcels yet.'
              : `No parcels match the "${statusFilter}" status filter.`}
          </p>
          <Link to="/book" className="btn btn-primary btn-sm">
            Book a Parcel
          </Link>
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId || parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancelParcel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
