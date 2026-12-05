import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Header from '../components/layout/Header';

test('work experience is part of the career profile journey', () => {
  render(<MemoryRouter><Header /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Experience worth building on.');
  expect(screen.getByRole('link', { name: 'Profile & qualifications' })).toHaveAttribute('href', '/profile');
  expect(screen.getByRole('link', { name: 'Work experience' })).toHaveAttribute('aria-current', 'page');
});
