import React from 'react';
import { Link } from 'react-router-dom';
import PageHeading from './PageHeading';
export default function Header() {
  return <><PageHeading title="Experience worth building on." eyebrow="CAREER PROFILE">Keep your roles, achievements, and skills ready for your next application.</PageHeading><nav className="page-tabs" aria-label="Profile tools"><Link to="/profile">Profile & qualifications</Link><Link to="/experiences" aria-current="page">Work experience</Link></nav></>;
}
