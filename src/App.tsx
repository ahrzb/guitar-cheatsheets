import { useEffect, useMemo, useState } from 'react';
import { NavLink, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Chords from './pages/Chords';
import EarTraining from './pages/EarTraining';
import HotkeysHelp from './pages/HotkeysHelp';
import Scales from './pages/Scales';
import Triads from './pages/Triads';
import WarpTest from './pages/WarpTest';
import AppLogoMark from './components/AppLogoMark';
import AudioSidebarControls from './components/AudioSidebarControls';
import ThemeToggle from './components/ThemeToggle';
import { EarTrainingNavIcon, HelpNavIcon, ScalesNavIcon, ShapesNavIcon, TriadsNavIcon } from './components/NavIcons';

const navItems = [
  { to: '/scales', label: 'Scales', Icon: ScalesNavIcon },
  { to: '/chords', label: 'Chords', Icon: TriadsNavIcon },
  { to: '/triads', label: 'Triads', Icon: ShapesNavIcon },
  { to: '/ear',    label: 'Ear',    Icon: EarTrainingNavIcon },
] as const;

export default function App() {
  const [open, setOpen] = useState(true);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const isTextField = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.isContentEditable) return true;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isTextField(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!(e.shiftKey && e.code === 'Slash')) return;
      e.preventDefault();
      if (pathname === '/help/hotkeys') {
        navigate(-1);
      } else {
        navigate('/help/hotkeys');
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [navigate, pathname]);

  const currentNav = useMemo(() => {
    if (pathname === '/help/hotkeys') {
      return { to: '/help/hotkeys' as const, label: 'Shortcuts', Icon: HelpNavIcon };
    }
    return (
      navItems.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`)) ?? navItems[0]
    );
  }, [pathname]);
  const CurrentPageIcon = currentNav.Icon;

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
        {/* Header · mobile: compact strip when closed; desktop: unchanged */}
        <div className="shrink-0 border-b border-gray-200 dark:border-gray-700 md:box-border md:flex md:h-12 md:items-center md:px-3 md:py-0">
          {/* Mobile — collapsed: guitar left, page icon centered, expand right */}
          <div
            className={`relative flex items-center justify-between px-3 py-2 md:hidden ${
              open ? 'hidden' : 'flex'
            }`}
          >
            <span className="z-10" aria-label="Guitar Cheatsheets">
              <AppLogoMark className="h-8 w-8 shrink-0 rounded-md" />
            </span>
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2"
              aria-hidden
            >
              <CurrentPageIcon className="h-5 w-5 text-gray-800 dark:text-gray-100" />
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="z-10 rounded p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              aria-expanded={false}
              aria-controls="site-nav"
              title="Open menu"
            >
              ▲
            </button>
          </div>

          {/* Mobile — open: title, theme, collapse */}
          <div
            className={`items-center gap-2 px-3 py-2 md:hidden ${open ? 'flex' : 'hidden'}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2 truncate text-sm font-bold text-gray-800 dark:text-gray-100">
              <AppLogoMark className="h-8 w-8 shrink-0 rounded-md" />
              <span className="truncate">Guitar Cheatsheets</span>
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              aria-expanded
              aria-controls="site-nav"
              title="Close menu"
            >
              ▼
            </button>
          </div>

          {/* Desktop header */}
          <div
            className={`hidden md:flex md:w-full md:items-center ${
              open ? 'md:justify-between' : 'md:justify-center'
            }`}
          >
            {open && (
              <span className="flex min-w-0 items-center gap-2 truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                <AppLogoMark className="h-8 w-8 shrink-0 rounded-md" />
                <span className="truncate">Guitar Cheatsheets</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              title={open ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <span className="hidden md:inline">{open ? '←' : '→'}</span>
            </button>
          </div>
        </div>

        {/* Nav: hidden on mobile when menu closed; capped height when open · desktop unchanged */}
        <div
          className={`md:contents ${
            open
              ? 'max-md:max-h-[min(20rem,calc(100dvh-5.5rem))] max-md:overflow-y-auto max-md:overscroll-y-contain'
              : 'max-md:hidden'
          }`}
        >
          <nav
            id="site-nav"
            className={`flex min-w-0 gap-1 [-webkit-overflow-scrolling:touch] md:flex-1 md:flex-col md:overflow-y-auto ${
              open
                ? 'max-md:flex max-md:flex-col max-md:gap-1 max-md:px-3 max-md:pb-3 max-md:pt-1 flex-row overflow-x-auto px-2 pb-2 md:p-3 md:pb-3'
                : 'flex-row justify-start overflow-x-auto px-2 pb-2 md:flex md:flex-col md:items-center md:gap-1 md:overflow-y-auto md:px-0 md:pt-3 md:pb-3'
            }`}
          >
            {navItems.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={navClass}
                title={label}
                aria-label={label}
                onClick={() => {
                  if (window.matchMedia('(max-width: 767.98px)').matches) setOpen(false);
                }}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {open ? <span>{label}</span> : null}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-gray-200 px-3 py-3 dark:border-gray-700 md:hidden">
            <AudioSidebarControls compact={false} />
          </div>
        </div>

        {/* md+: sound + theme pinned to bottom; collapsed rail is 48px — use minimal horizontal padding */}
        <div className="mt-auto hidden min-w-0 shrink-0 flex-col gap-3 border-t border-gray-200 dark:border-gray-700 md:flex md:p-3">
          <AudioSidebarControls compact={!open} />
          <ThemeToggle compact={!open} />
        </div>
      </aside>

      <main className="w-full min-w-0 min-h-0 flex-1 overflow-x-auto p-4 sm:p-6 lg:p-8">
        <Routes>
          <Route path="/" element={<Navigate to="/scales" replace />} />
          <Route path="/scales" element={<Scales />} />
          <Route path="/scales/:scaleId" element={<Scales />} />
          <Route path="/scales/:scaleId/:tonic" element={<Scales />} />
          <Route path="/chords" element={<Chords />} />
          <Route path="/chords/:quality" element={<Chords />} />
          <Route path="/chords/:quality/:root" element={<Chords />} />
          <Route path="/triads" element={<Triads />} />
          <Route path="/ear" element={<EarTraining />} />
          <Route path="/help/hotkeys" element={<HotkeysHelp />} />
          <Route path="/warptest" element={<WarpTest />} />
        </Routes>
      </main>
    </div>
  );
}
