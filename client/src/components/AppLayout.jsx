import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCountProvider, useAlertCount } from '../context/AlertCountContext';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/queue', label: 'Queue' },
  { to: '/alerts', label: 'Alerts', badge: true },
  { to: '/team', label: 'Team', supervisorOnly: true },
];

function Shell() {
  const { user, logout } = useAuth();
  const { count, breaching, refresh } = useAlertCount();
  const location = useLocation();

  // Refresh the badge whenever the user moves to another page
  useEffect(() => {
    refresh();
  }, [location.pathname, refresh]);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 bg-ink text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 md:px-10">
          <div className="font-heading text-xl font-bold">Support Queue</div>

          {/* On a phone the links drop to their own row under the brand */}
          <nav
            className="order-last flex w-full gap-1 overflow-x-auto md:order-none md:w-auto"
            aria-label="Main"
          >
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  'flex items-center gap-2 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors ' +
                  (isActive
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white')
                }
              >
                {item.label}
                {item.badge && count > 0 && (
                  <span
                    aria-label={count + ' active alerts'}
                    className={
                      'rounded-full px-2 py-0.5 text-xs font-bold ' +
                      (breaching > 0 ? 'bg-danger text-white' : 'bg-amber-400 text-ink')
                    }
                  >
                    {count}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <strong className="hidden sm:block">{user.name}</strong>
            <span className={'chip chip-' + user.role}>{user.role}</span>
            <button
              className="btn btn-sm border-white/30 text-white hover:border-white"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-7xl px-4 py-8 md:px-10">
        <Outlet />
      </main>
    </div>
  );
}

export default function AppLayout() {
  return (
    <AlertCountProvider>
      <Shell />
    </AlertCountProvider>
  );
}