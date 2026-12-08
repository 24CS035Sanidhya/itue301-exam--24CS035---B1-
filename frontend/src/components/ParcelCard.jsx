const STATUS_COLOR_MAP = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

const STATUS_LABEL_MAP = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const normalizedStatus =
    typeof status === 'string' ? status.toLowerCase().trim() : '';
  const badgeColor = STATUS_COLOR_MAP[normalizedStatus] || 'grey';
  const statusLabel =
    STATUS_LABEL_MAP[normalizedStatus] || status || 'Unknown';

  const normalizedService =
    typeof serviceType === 'string' ? serviceType.toLowerCase().trim() : '';
  const isExpress = normalizedService === 'express';
  const isBooked = normalizedStatus === 'booked';

  const formattedWeight =
    weightKg !== null && weightKg !== undefined && weightKg !== ''
      ? `${weightKg} kg`
      : '—';

  const formattedCharge =
    charge !== null && charge !== undefined && charge !== ''
      ? `₹${charge}`
      : '—';

  const formattedService = serviceType
    ? serviceType.charAt(0).toUpperCase() + serviceType.slice(1)
    : 'Standard';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div className="parcel-id-group">
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId || 'Unavailable'}</h3>
        </div>
        <div className="parcel-badges">
          {isExpress && <span className="tag-express">EXPRESS</span>}
          <span className={`status-badge badge-${badgeColor}`}>
            {statusLabel}
          </span>
        </div>
      </div>

      <dl className="parcel-details">
        <div className="parcel-detail-row">
          <dt>Destination</dt>
          <dd>{destinationCity || '—'}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Weight</dt>
          <dd>{formattedWeight}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Service Type</dt>
          <dd>{formattedService}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Charge</dt>
          <dd className="parcel-charge">{formattedCharge}</dd>
        </div>
      </dl>

      {isBooked && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => {
              if (onCancel) {
                onCancel(trackingId);
              }
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
