import { useTheme } from '../theme/ThemeContext.jsx';
import Button from './Button.jsx';

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <Button
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
    >
      {isDark ? 'Light' : 'Dark'} mode
    </Button>
  );
}
