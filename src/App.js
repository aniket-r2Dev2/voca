import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navigation from './components/layout/Navigation';
import { migrateLegacyCareerProfile } from './utils/careerProfile';
import { hasStoredCareerData } from './utils/localDataPrivacy';
import Overview from './pages/Overview';
import useTheme from './hooks/useTheme';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Tailor = lazy(() => import('./pages/Tailor'));
const Resume = lazy(() => import('./pages/Resume'));
const JobMatch = lazy(() => import('./pages/JobMatch'));

const CareerProfile = lazy(() => import('./pages/CareerProfile'));
const Applications = lazy(() => import('./pages/Applications'));
const Interviews = lazy(() => import('./pages/Interviews'));

function RouteFocus({ menuOpen }) {
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  useEffect(() => {
    if (!menuOpen && previous.current !== pathname) {
      document.getElementById('workspace-content')?.focus();
      window.scrollTo(0, 0);
      previous.current = pathname;
    }
  }, [pathname, menuOpen]);
  return null;
}

const getBrowserStorage = () => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

const App = () => {
  useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileBootstrap] = useState(() => {
    const storage = getBrowserStorage();
    if (storage && !hasStoredCareerData(storage)) {
      return { status: 'empty' }; // Opening an empty app must not recreate deleted data.
    }
    return migrateLegacyCareerProfile(storage);
  });

  return (
    <Router>
      <div className="voca-shell">
        <Navigation open={menuOpen} setOpen={setMenuOpen} />
        <RouteFocus menuOpen={menuOpen} />
        <main inert={menuOpen ? true : undefined} className="workspace-content" id="workspace-content" tabIndex={-1}>
        {(profileBootstrap.status === 'error' || profileBootstrap.status === 'invalid-canonical') && (
          <div className="mx-auto mt-4 max-w-4xl px-4" role="alert">
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
              Voca could not load its new career profile. Your existing browser data has been left untouched.
              Please export a backup before making further changes.
            </p>
          </div>
        )}
        <Suspense fallback={<p className="career-page" role="status">Loading your workspace…</p>}><Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/profile" element={<CareerProfile />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/interviews" element={<Interviews />} />
          <Route path="/settings" element={<Resume dataOnly />} />
          <Route path="/experiences" element={<Dashboard />} />
          <Route path="/tailor" element={<Tailor />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="/job-match" element={<JobMatch />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes></Suspense>
        </main>
      </div>
    </Router>
  );
};

export default App;
