import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Add a line here for each new page (Queue, Dashboard, Alerts...)
const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/queue', label: 'Queue' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Support Queue</div>

        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <strong>{user.name}</strong>
          <span className={`chip chip-${user.role}`}>{user.role}</span>
          <button className="btn btn-quiet btn-block" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}