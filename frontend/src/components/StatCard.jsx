export default function StatCard({ label, value, note, tone = '' }) {
  return (
    <div className={`card stat ${tone}`}>
      <span className="stat-label">{label}</span>
      <strong>{value ?? '--'}</strong>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}
