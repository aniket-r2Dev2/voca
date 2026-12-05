import React from 'react';
export default function PageHeading({ eyebrow = 'YOUR CAREER, IN FOCUS', title, children, action }) {
  return <header className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p className="page-description">{children}</p>}</div>{action}</header>;
}
