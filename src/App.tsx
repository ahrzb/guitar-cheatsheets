import { useState } from 'react';
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import Scales from './pages/Scales';
import Triads from './pages/Triads';
import ThemeToggle from './components/ThemeToggle';

const navItems = [
  { to: '/scales', label: 'Scales' },
  { to: '/triads', label: 'Triads' },
];

export default function App() {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex min-h-screen bg-white text-gray-900 transition-colors dark:bg-gray-950 dark:text-gray-100">
      {/* Left sidebar */}
      <aside
        className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-gray-200 bg-white transition-all duration-200 dark:border-gray-700 dark:bg-gray-900 ${
          open ? 'w-52' : 'w-12'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 p-3 dark:border-gray-700">
          {open && (
            <span className="truncate text-sm font-bold text-gray-800 dark:text-gray-100">
              🎸 Guitar Cheatsheets
            </span>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="ml-auto rounded p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            title={open ? 'Collapse' : 'Expand'}
          >
            {open ? '←' : '→'}
          </button>
        </div>
        {open && (
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors
                  ${isActive
                    ? 'bg-gray-900 text-white shadow-sm dark:bg-gray-800 dark:text-gray-50 dark:shadow-none dark:ring-1 dark:ring-amber-500/35'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800/90 dark:hover:text-gray-200'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
        <div
          className={`mt-auto shrink-0 border-t border-gray-200 dark:border-gray-700 ${open ? 'p-3' : 'flex justify-center py-2'}`}
        >
          <ThemeToggle compact={!open} />
        </div>
      </aside>

      {/* Page content */}
      <main className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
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
