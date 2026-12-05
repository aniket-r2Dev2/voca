import { useEffect, useState } from 'react';

// Appearance follows the OS live, without persisting an overriding preference.
export default function useTheme() {
  const [isDark, setIsDark] = useState(() => Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = Boolean(media?.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };
    apply();
    media?.addEventListener?.('change', apply);
    return () => media?.removeEventListener?.('change', apply);
  }, []);
  return { isDark };
}
