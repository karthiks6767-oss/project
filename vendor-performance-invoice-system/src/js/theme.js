const THEME_STORAGE_KEY = 'vpims_theme_preference';

export function getStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function isDarkTheme() {
  return document.documentElement.classList.contains('dark');
}

export function getTheme() {
  return isDarkTheme() ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  const root = document.documentElement;
  if (normalized === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage write errors
  }
  return normalized;
}

export function toggleTheme() {
  return applyTheme(isDarkTheme() ? 'light' : 'dark');
}

export function initTheme() {
  return applyTheme(getStoredTheme());
}
