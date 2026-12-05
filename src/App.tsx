import { ThemeToggle } from './ui/ThemeToggle';

export function App() {
  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <h1 className="text-lg font-semibold">ClariNote</h1>
        <ThemeToggle />
      </header>
      <div className="flex min-h-0 flex-1">
        <aside aria-label="Sidebar" className="w-64 shrink-0 border-r bg-sidebar p-4" />
        <main className="flex-1 overflow-auto p-4" />
      </div>
    </div>
  );
}
