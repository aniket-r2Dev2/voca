import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeading from '../components/layout/PageHeading';
import ProfileForm from '../components/forms/ProfileForm';
import ResumeSectionsForm from '../components/forms/ResumeSectionsForm';
import useProfile from '../hooks/useProfile';
import useResumeSections from '../hooks/useResumeSections';

export default function CareerProfile() {
  const { profile, updateProfile } = useProfile();
  const { education, certifications, projects, updateSections } = useResumeSections();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  return <div className="career-page"><PageHeading title="The foundation of your next chapter." eyebrow="CAREER PROFILE">Keep the details that make you, you. Your master profile stays separate from job-specific resumes.</PageHeading>
    <nav className="page-tabs" aria-label="Profile tools"><Link to="/profile" aria-current="page">Profile & qualifications</Link><Link to="/experiences">Work experience</Link></nav>
    {message && <p className="success-notice" role="status">{message}</p>}
    {editing ? <ProfileForm profile={profile} onUpdate={value => { if (updateProfile(value)) { setEditing(false); setMessage('Profile saved on this device.'); } }} onCancel={() => setEditing(false)} /> : <section className="panel profile-summary"><div><span className="eyebrow">YOUR PROFESSIONAL PROFILE</span><h2>{profile.fullName || 'Make a memorable introduction.'}</h2><p>{profile.headline || 'Add your name, headline, contact details, and a short professional summary.'}</p>{profile.summary && <p className="preserve-lines">{profile.summary}</p>}<p className="muted">{[profile.email,profile.location].filter(Boolean).join(' · ')}</p></div><button className="secondary-button" onClick={() => setEditing(true)}>{profile.fullName ? 'Edit profile' : 'Add profile'}</button></section>}
    <section><div className="section-title"><h2>Qualifications & projects</h2><span className="muted">Changes save as you type</span></div><ResumeSectionsForm education={education} certifications={certifications} projects={projects} onChange={(key, value) => updateSections({ [key]: value })} /></section>
    <div className="panel inline-callout"><div><h2>Ready to put it on paper?</h2><p>Choose a template or tailor a separate copy for a role.</p></div><Link className="secondary-button" to="/resume">Build a resume</Link></div>
  </div>;
}
