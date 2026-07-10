import ThemeToggle from './ThemeToggle.jsx';

export default function Header() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="text-base font-semibold">CustomerIQ</span>
        <ThemeToggle />
      </div>
    </header>
  );
}
