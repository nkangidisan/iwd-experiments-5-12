import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import api from '../services/api';

const links = [
  { to: '/', label: 'Overview' },
  { to: '/sentiment', label: 'Text Mood' },
  { to: '/image', label: 'Image Scene' },
  { to: '/history', label: 'Records' },
];

// Top navigation bar shared by every page. The two badges show whether
// the Flask API and MongoDB can be reached.
export default function Layout() {
  const [health, setHealth] = useState({ api: 'checking', db: 'checking' });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.get('/health')
      .then((res) => setHealth({ api: 'online', db: res.data.database }))
      .catch(() => setHealth({ api: 'offline', db: 'unknown' }));
  }, []);

  const badge = (ok, bad) => (ok ? 'badge ok' : bad ? 'badge bad' : 'badge');

  return (
    <div className="app">
      <header className="nav">
        <div className="logo"><span className="logo-mark">IL</span> InsightLab</div>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Open menu">&#9776;</button>
        <nav className={open ? 'links open' : 'links'}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end onClick={() => setOpen(false)}>{l.label}</NavLink>
          ))}
        </nav>
        <div className="badges">
          <span className={badge(health.api === 'online', health.api === 'offline')}>API {health.api}</span>
          <span className={badge(health.db === 'connected', health.db !== 'checking' && health.db !== 'connected')}>DB {health.db}</span>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <footer className="foot">
        <span>InsightLab, IWD Experiments 5 to 12</span>
        <span>Nkangi Disan &middot; 92400198026</span>
      </footer>
    </div>
  );
}
