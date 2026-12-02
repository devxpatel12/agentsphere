export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          AgentSphere
        </h1>
        <p className="text-[var(--color-text-secondary)]">
          Autonomous AI research and productivity platform
        </p>
        <div className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-sm text-[var(--color-text-secondary)]">
          <span className="size-2 rounded-full bg-[var(--color-warning)]" />
          Phase 1 — foundation in progress
        </div>
      </div>
    </main>
  );
}
