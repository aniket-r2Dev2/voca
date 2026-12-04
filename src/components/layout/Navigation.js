import React, { useEffect } from 'react';
import { LayoutDashboard, UserRound, FileText, ScanText, BriefcaseBusiness, MessagesSquare, Settings, Menu, X, ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const links = [
  ['/', 'Overview', LayoutDashboard], ['/profile', 'Career profile', UserRound],
  ['/resume', 'Resumes', FileText], ['/job-match', 'Job analysis', ScanText],
  ['/applications', 'Applications', BriefcaseBusiness], ['/interviews', 'Interview prep', MessagesSquare],
];
export default function Navigation({ open, setOpen }) {
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname, setOpen]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const closeOnDesktop = () => { if (!media.matches) setOpen(false); };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, [setOpen]);
  const active = path => path === '/' ? pathname === '/' : path === '/profile' ? ['/profile', '/experiences'].includes(pathname) : path === '/resume' ? ['/resume', '/tailor'].includes(pathname) : pathname === path;
  return <>
    <a href="#workspace-content" onClick={event => { event.preventDefault(); document.getElementById('workspace-content')?.focus(); }} className="skip-link">Skip to content</a>
    <header className="mobile-header">
      <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">v</span>voca<span className="brand-dot">.</span></Link>
      <button className="icon-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="career-navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </header>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`} id="career-navigation" onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); document.querySelector('[aria-controls="career-navigation"]')?.focus(); } }}>
      <Link className="brand desktop-brand" to="/" aria-label="Voca overview"><span className="brand-mark" aria-hidden="true">v</span>voca<span className="brand-dot">.</span></Link>
      <p className="nav-caption">YOUR WORKSPACE</p>
      <nav aria-label="Career workspace">
        {links.map(([path, label, Icon]) => <Link key={path} to={path} aria-current={active(path) ? 'page' : undefined} className={`nav-item ${active(path) ? 'selected' : ''}`}><Icon size={19} aria-hidden="true" />{label}</Link>)}
      </nav>
      <div className="sidebar-bottom">
        <Link to="/settings" aria-current={active('/settings') ? 'page' : undefined} className={`nav-item ${active('/settings') ? 'selected' : ''}`}><Settings size={19} aria-hidden="true" />Settings & data</Link>
        <div className="local-note"><ShieldCheck size={18} aria-hidden="true" /><span>Your workspace, on this device.<small>No account required.</small></span></div>
      </div>
    </aside>
  </>;
}
