import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ScanText, BriefcaseBusiness, MessagesSquare, Check, Plus } from 'lucide-react';
import useCareerStore from '../hooks/useCareerStore';
import PageHeading from '../components/layout/PageHeading';
import { validWorkspace, applicationStatuses } from '../utils/careerWorkspace';

export default function Overview() {
  const { careerProfile: career } = useCareerStore();
  const valid = career && validWorkspace(career);
  const applications = valid ? career.applications || [] : [];
  const stories = valid ? career.interviewStories || [] : [];
  const drafts = career?.tailorDrafts || [];
  const steps = [
    ['Build your career profile', 'Keep your experience and achievements in one place.', '/profile', Boolean(career?.profile.fullName)],
    ['Create a tailored resume', 'Start from your resume and a job description.', '/tailor', Boolean(drafts.length)],
    ['Keep applications moving', 'Record your next step for every opportunity.', '/applications', Boolean(applications.length)],
  ];
  return <div className="career-page">
    <PageHeading title="Your next chapter starts here." action={<Link className="primary-button" to="/tailor"><Plus size={18} aria-hidden="true" />Tailor my resume</Link>}>A little clarity. A confident next step. Your job search, together in one workspace.</PageHeading>
    {!valid && <p role="alert" className="error-notice">Some saved data could not be read. Visit Settings & data to restore a valid backup.</p>}
    <section className="overview-hero" aria-label="Start with a role"><div><span className="eyebrow">MAKE YOUR NEXT MOVE</span><h2>Good experience deserves<br />a great introduction.</h2><p>Bring your resume and the role you want. Review a tailored version, with every change in your control.</p><Link className="light-button" to="/tailor">Create a tailored resume</Link></div><div className="hero-detail" aria-hidden="true"><div className="document-shape"><span className="document-kicker">YOUR NEXT OPPORTUNITY</span><span className="document-title">A story only<br />you can tell.</span><i /><i /><i /><span className="document-seal"><Check size={16} /> Reviewed by you</span></div></div></section>
    <section className="stat-grid" aria-label="Your workspace at a glance">
      {[[drafts.length, 'Saved resumes', '/tailor'], [applications.filter(a => !['Rejected', 'Withdrawn'].includes(a.status)).length, 'Active applications', '/applications'], [applications.filter(a => a.status === 'Interview').length, 'Interview stage', '/applications'], [stories.length, 'Prepared stories', '/interviews']].map(([count, label, to]) => <Link className="stat-card" key={label} to={to}><span>{label}</span><strong>{count}</strong><small>View workspace</small></Link>)}
    </section>
    <div className="overview-columns"><section className="panel"><div className="section-title"><h2>Your next steps</h2><span className="muted">At your own pace</span></div><ol className="next-steps">{steps.map(([title, description, to, done]) => <li key={to}><span className={`step-check ${done ? 'complete' : ''}`} aria-label={done ? 'Started' : 'Not started'}>{done ? <Check size={16} /> : <span />}</span><Link to={to}><strong>{title}</strong><span>{description}</span></Link></li>)}</ol></section>
    <section className="panel"><div className="section-title"><h2>Application activity</h2><Link to="/applications">View all</Link></div>{applications.length ? <ul className="activity-list">{applications.slice().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,3).map(a => <li key={a.id}><div><strong>{a.role}</strong><span>{a.company}</span></div><span className="status-pill">{applicationStatuses.includes(a.status) ? a.status : ''}</span></li>)}</ul> : <div className="quiet-empty"><BriefcaseBusiness size={28} aria-hidden="true" /><h3>A fresh start.</h3><p>Save an opportunity to keep its details and next steps close.</p><Link to="/applications">Add your first application</Link></div>}</section></div>
    <section><div className="section-title"><h2>A place for every step</h2><span className="muted">From profile to preparation</span></div><div className="tool-grid">{[[FileText,'Build a resume','Turn your profile into a polished PDF or DOCX.','/resume'],[ScanText,'Understand a role','Compare job requirements with your saved profile.','/job-match'],[MessagesSquare,'Prepare your stories','Practice answers grounded in your own experience.','/interviews']].map(([Icon,title,description,to]) => <Link key={to} to={to} className="tool-card"><Icon size={22} aria-hidden="true" /><h3>{title}</h3><p>{description}</p><span>Open workspace</span></Link>)}</div></section>
  </div>;
}
