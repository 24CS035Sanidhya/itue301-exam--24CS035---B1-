export default function AgentPanel() {
  return (
    <section className="page-section">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="muted-text">
          Dispatch workspace for updating parcel transit statuses.
        </p>
      </div>

      <div className="card">
        <h2>Parcel Status Updates</h2>
        <p className="muted-text">
          This lazy-loaded panel is ready for Task 2 API integration, where
          authorized courier agents will look up parcels by tracking ID and
          advance their status (Booked → In Transit → Out for Delivery →
          Delivered).
        </p>
        <div className="state-box">
          Status update controls will appear here once connected to the agent
          API endpoints.
        </div>
      </div>
    </section>
  );
}
