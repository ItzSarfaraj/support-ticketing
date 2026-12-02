import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Add a line here for each new page (Alerts, Dashboard...)
const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/queue', label: 'Queue' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="grid min-h-full md:grid-cols-[240px_1fr]">
      <aside className="flex flex-row flex-wrap items-center gap-x-6 gap-y-3 bg-ink px-4 py-5 text-white md:sticky md:top-0 md:h-screen md:flex-col md:flex-nowrap md:items-stretch md:gap-7">
        <div className="font-heading px-2 text-xl font-bold">Support Queue</div>

        <nav className="flex gap-1 md:flex-col" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                'block rounded px-3 py-2 font-medium transition-colors ' +
                (isActive
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 md:ml-0 md:mt-auto md:block md:border-t md:border-white/15 md:pt-4">
          <strong className="block">{user.name}</strong>
          <span className={'chip chip-' + user.role + ' md:mb-3 md:mt-1'}>{user.role}</span>
          <button
            className="btn border-white/30 text-white hover:border-white md:w-full"
            onClick={logout}
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 w-full max-w-7xl px-4 py-8 md:px-10">
        <Outlet />
      </main>
    </div>
  );
}