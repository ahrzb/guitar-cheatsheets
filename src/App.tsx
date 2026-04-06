import { useState } from 'react';
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import Scales from './pages/Scales';
import Triads from './pages/Triads';
import ThemeToggle from './components/ThemeToggle';
import { ScalesNavIcon, TriadsNavIcon } from './components/NavIcons';

const navItems = [
  { to: '/scales', label: 'Scales', Icon: ScalesNavIcon },
  { to: '/triads', label: 'Triads', Icon: TriadsNavIcon },
] as const;

export default function App() {
  const [open, setOpen] = useState(true);

  const navClass = ({ isActive }: { isActive: boolean }) => {
    const layout = open
      ? 'gap-2 px-3 py-2 whitespace-nowrap md:whitespace-normal'
      : 'gap-0 justify-start px-3 py-2 md:w-fit md:justify-center md:self-center md:px-1.5 md:py-2 whitespace-nowrap md:whitespace-normal';
    return `flex shrink-0 items-center rounded-md text-sm font-medium transition-colors ${layout} ${
      isActive
        ? `bg-gray-900 text-white shadow-sm dark:bg-gray-800 dark:text-gray-50 dark:shadow-none dark:ring-1 dark:ring-amber-500/35 ${
            open ? '' : 'md:ring-inset'
          }`
        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800/90 dark:hover:text-gray-200'
    }`;
  };

  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-white text-gray-900 transition-colors dark:bg-gray-950 dark:text-gray-100 md:flex-row">
      {/* Mobile: top bar · md+: left sidebar */}
      <aside
        className={`sticky top-0 z-30 flex w-full shrink-0 flex-col border-b border-gray-200 bg-white transition-all duration-200 dark:border-gray-700 dark:bg-gray-900 md:h-screen md:min-w-0 md:border-b-0 md:border-r md:overflow-x-hidden ${
          open ? 'md:w-52' : 'md:w-12'
        }`}
      >
        {/* Header: title + collapse (+ theme on mobile only) */}
        <div
          className={`flex shrink-0 items-center gap-2 border-b border-gray-200 p-2 dark:border-gray-700 md:box-border md:h-12 md:px-3 md:py-0 ${
            open ? 'justify-between' : 'justify-end md:justify-center'
          }`}
        >
          {open && (
            <span className="min-w-0 truncate text-sm font-bold text-gray-800 dark:text-gray-100">
              🎸 Guitar Cheatsheets
            </span>
          )}
          <div className="flex shrink-0 items-center gap-1">
            <div className="md:hidden">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              title={open ? 'Collapse' : 'Expand'}
            >
              <span className="md:hidden">{open ? '▼' : '▲'}</span>
              <span className="hidden md:inline">{open ? '←' : '→'}</span>
            </button>
          </div>
        </div>

        <nav
          className={`flex min-w-0 gap-1 [-webkit-overflow-scrolling:touch] md:flex-1 md:flex-col md:overflow-y-auto ${
            open
              ? 'flex-row overflow-x-auto px-2 pb-2 md:p-3 md:pb-3'
              : 'flex-row justify-start overflow-x-auto px-2 pb-2 md:flex-col md:items-center md:gap-1 md:overflow-y-auto md:px-0 md:pt-3 md:pb-3'
          }`}
        >
          {navItems.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={navClass}
              title={label}
              aria-label={label}
              end
            >
              <Icon className="h-5 w-5 shrink-0" />
              {open ? <span>{label}</span> : null}
            </NavLink>
          ))}
        </nav>

        {/* md+: theme pinned to bottom; collapsed rail is 48px — use minimal horizontal padding */}
        <div className="mt-auto hidden min-w-0 shrink-0 border-t border-gray-200 dark:border-gray-700 md:block md:p-3">
          <ThemeToggle compact={!open} />
        </div>
      </aside>

      <main className="w-full min-w-0 min-h-0 flex-1 overflow-x-auto p-4 sm:p-6 lg:p-8">
        <Routes>
          <Route path="/" element={<Navigate to="/scales" replace />} />
          <Route path="/scales" element={<Scales />} />
          <Route path="/triads" element={<Triads />} />
          <Route path="/pentatonic-scale" element={<Navigate to="/scales" replace />} />
          <Route path="/minor-pentatonic" element={<Navigate to="/scales" replace />} />
          <Route path="/diatonic-scale" element={<Navigate to="/scales" replace />} />
          <Route path="/natural-minor" element={<Navigate to="/scales" replace />} />
        </Routes>
      </main>
    </div>
  );
}
