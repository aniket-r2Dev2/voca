import React from 'react';
import { render, act } from '@testing-library/react';
import useTheme from '../hooks/useTheme';

test('follows system appearance live and removes its listener on unmount', () => {
  let changed;
  const media = { matches: true, addEventListener: jest.fn((_, cb) => { changed = cb; }), removeEventListener: jest.fn() };
  window.matchMedia = jest.fn(() => media);
  localStorage.setItem('work-exp-theme', 'light');
  function Theme() { useTheme(); return null; }
  const { unmount } = render(<Theme />);
  expect(document.documentElement).toHaveClass('dark');
  act(() => { media.matches = false; changed(); });
  expect(document.documentElement).not.toHaveClass('dark');
  expect(document.documentElement.style.colorScheme).toBe('light');
  unmount();
  expect(media.removeEventListener).toHaveBeenCalledWith('change', changed);
});
