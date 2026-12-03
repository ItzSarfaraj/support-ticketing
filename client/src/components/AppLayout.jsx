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

// "Sam Supervisor" -> "SS"
function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function Shell() {
  const { user, logout } = useAuth();
  const { count, breaching, refresh } = useAlertCount();
  const location = useLocation();

  // Refresh the badge whenever the user moves to another page
  useEffect(() => {
    refresh();
  }, [location.pathname, refresh]);

  // Agents never see links marked supervisorOnly
  const links = NAV.filter((item) => !item.supervisorOnly || user.role === 'supervisor');

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-ink text-white shadow-lg shadow-black/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 md:px-10">
          <NavLink to="/" className="flex items-center gap-2.5" aria-label="Support Queue home">
            <span className="grid size-8 place-items-center rounded-lg bg-brand font-heading text-sm font-bold">
              SQ
            </span>
            <span className="font-heading text-xl font-bold">Support Queue</span>
          </NavLink>

          {/* On a phone the links drop to their own row under the brand */}
          <nav
            className="order-last flex w-full gap-1 overflow-x-auto md:order-none md:w-auto"
            aria-label="Main"
          >
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  'relative flex items-center gap-2 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors ' +
                  (isActive
                    ? "bg-white/15 text-white after:absolute after:inset-x-3 after:-bottom-3 after:h-0.5 after:rounded-full after:bg-brand after:content-[''] md:after:bottom-[-13px]"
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
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-full bg-white/15 text-xs font-bold"
              >
                {initials(user.name)}
              </span>
              <div className="hidden leading-tight sm:block">
                <div className="text-sm font-semibold">{user.name}</div>
                <div className="text-xs capitalize text-slate-300">{user.role}</div>
              </div>
            </div>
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