// One component for loading, error, empty and success messages.
export default function Alert({ type = 'info', children }) {
  return <div className={`alert ${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}
