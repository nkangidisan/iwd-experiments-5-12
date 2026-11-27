import { useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api';
import StatCard from '../components/StatCard.jsx';
import Alert from '../components/Alert.jsx';
import { TrendChart, DonutChart, HBarChart } from '../components/ChartPanel.jsx';

const pct = (v) => (v == null ? '--' : `${(v * 100).toFixed(1)}%`);
const dayLabel = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    // statistics for the charts and the five latest records, requested together
    Promise.all([api.get('/stats'), api.get('/predictions', { params: { limit: 5 } })])
      .then(([s, p]) => { setStats(s.data); setRecent(p.data); })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <Alert type="error">{error}</Alert>;
  if (!stats) return <Alert>Loading overview...</Alert>;

  const m = stats.model;
  const imageLabels = stats.image_counts.map((r) => r.label);
  const imageValues = stats.image_counts.map((r) => r.count);

  return (
    <>
      <div className="head">
        <div>
          <p className="eyebrow">Experiment 7</p>
          <h1>Model overview</h1>
          <p className="sub">Live numbers from MongoDB and the test results of the sentiment model.</p>
        </div>
      </div>

      <section className="stats">
        <StatCard label="Saved predictions" value={stats.total} note={`${stats.by_type.sentiment} text and ${stats.by_type.image} image`} />
        <StatCard label="Test accuracy" value={pct(m.accuracy)} note={`${m.test_size} labelled sentences`} tone="teal" />
        <StatCard label="Macro F1" value={m.macro.f1.toFixed(3)} note={`precision ${m.macro.precision}, recall ${m.macro.recall}`} tone="indigo" />
        <StatCard label="Mean confidence" value={pct(stats.average_confidence)} note="over every saved prediction" />
      </section>

      <section className="cols">
        <div className="card wide"><TrendChart title="Daily activity, last 7 days" labels={stats.days.map(dayLabel)} counts={stats.daily_counts} confidence={stats.daily_confidence} /></div>
        <div className="card"><DonutChart title="Text mood split" labels={stats.sentiment_labels} values={stats.sentiment_counts} /></div>
      </section>

      <section className="cols">
        <div className="card">
          <h2>Confusion matrix</h2>
          <p className="muted">Rows: true label. Columns: predicted label.</p>
          <table className="table matrix">
            <thead><tr><th></th>{m.labels.map((l) => <th key={l}>{l}</th>)}</tr></thead>
            <tbody>
              {m.confusion_matrix.map((row, i) => (
                <tr key={i}>
                  <th>{m.labels[i]}</th>
                  {row.map((v, j) => <td key={j} className={i === j ? 'hit' : v ? 'miss' : ''}>{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <table className="table">
            <thead><tr><th>Class</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
            <tbody>
              {m.labels.map((l) => (
                <tr key={l}><td>{l}</td><td>{m.per_class[l].precision}</td><td>{m.per_class[l].recall}</td><td>{m.per_class[l].f1}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          {imageLabels.length ? <HBarChart title="Image scenes detected" labels={imageLabels} values={imageValues} />
            : <Alert>No images classified yet.</Alert>}
        </div>
      </section>

      <section className="card">
        <h2>Latest activity</h2>
        {recent.length === 0 ? <Alert>Nothing saved yet. Try Text Mood or Image Scene.</Alert> : (
          <ul className="feed">
            {recent.map((r) => (
              <li key={r.id}>
                <span className={`pill ${r.label.split(' ')[0]}`}>{r.label}</span>
                <span className="feed-text">{r.input}</span>
                <span className="muted">{pct(r.confidence)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
