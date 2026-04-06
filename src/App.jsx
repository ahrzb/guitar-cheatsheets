import { useState } from 'react';
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import Scales from './pages/Scales';
import Triads from './pages/Triads';

const navItems = [
  { to: '/scales', label: 'Scales' },
  { to: '/triads', label: 'Triads' },
];

export default function App() {
  const [open, setOpen] = useState(true);

  return (
    <div className="min-h-screen bg-white text-gray-900 flex">
      {/* Left sidebar */}
      <aside className={`shrink-0 border-r border-gray-200 flex flex-col transition-all duration-200 ${open ? 'w-52' : 'w-12'}`}>
        <div className="flex items-center justify-between p-3 border-b border-gray-200">
          {open && <span className="font-bold text-gray-800 text-sm truncate">🎸 Guitar Cheatsheets</span>}
          <button
            onClick={() => setOpen((o) => !o)}
            className="ml-auto p-1 rounded hover:bg-gray-100 text-gray-500"
            title={open ? 'Collapse' : 'Expand'}
          >
            {open ? '←' : '→'}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 p-3">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded text-sm font-medium transition-colors
                  ${isActive
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:bg-gray-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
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
