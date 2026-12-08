import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadParcels = useCallback(
    async (signal) => {
      if (!isMountedRef.current) return;
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal,
        });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to fetch parcels');
        }

        const data = await response.json();
        const list = Array.isArray(data)
          ? data
          : data.parcels || data.data || [];

        if (isMountedRef.current) {
          setParcels(list);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (isMountedRef.current) {
          setError('Unable to load your parcels. Please try again.');
          setParcels([]);
        }
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    },
    [token, logout, navigate]
  );

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    loadParcels(controller.signal);
    return () => controller.abort();
  }, [token, loadParcels]);

  const handleCancelParcel = async (trackingId) => {
    if (cancellingId) return;

    const targetParcel = parcels.find((p) => p.trackingId === trackingId);
    const parcelId = targetParcel?._id || targetParcel?.id;

    if (!parcelId) {
      setActionError(
        'Cannot cancel this parcel because its document ID is missing.'
      );
      return;
    }

    setCancellingId(parcelId);
    setActionError('');
    setActionSuccess('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/parcels/${encodeURIComponent(parcelId)}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (isMountedRef.current) {
          setActionError(
            data.message || `Could not cancel parcel ${trackingId}.`
          );
        }
        return;
      }

      const updatedParcel = data.parcel || data.data || data;

      if (isMountedRef.current) {
        setParcels((prev) =>
          prev.map((parcel) =>
            (parcel._id || parcel.id) === parcelId
              ? {
                  ...parcel,
                  ...updatedParcel,
                  status: updatedParcel.status || 'cancelled',
                }
              : parcel
          )
        );
        setActionSuccess(`Parcel ${trackingId} has been cancelled.`);
      }
    } catch {
      if (isMountedRef.current) {
        setActionError('Unable to reach the server to cancel this parcel.');
      }
    } finally {
      if (isMountedRef.current) {
        setCancellingId(null);
      }
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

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
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {cancellingId && (
        <div className="alert alert-info" role="status">
          Cancelling parcel…
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="alert alert-success" role="status">
          {actionSuccess}
        </div>
      )}

      {loading ? (
        <div className="state-box" role="status">
          Loading your parcels…
        </div>
      ) : error ? (
        <div className="state-box state-box-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => loadParcels()}
          >
            Retry
          </button>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="state-box">
          <p className="empty-title">No parcels found</p>
          <p className="muted-text">
            {statusFilter === 'All'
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
              key={parcel._id || parcel.id || parcel.trackingId}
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
