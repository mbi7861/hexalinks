/**
 * Shown the moment an admin tab is clicked, while the server renders the page
 * (sessions and content come from MongoDB, so there's always a round trip).
 * Also lets Next prefetch this shell for every sidebar link.
 */
export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-5">
      <div className="h-9 w-56 rounded-xl bg-ink/[0.07]" />
      <div className="h-4 w-80 max-w-full rounded-lg bg-ink/[0.05]" />
      <div className="nx-glass h-64 rounded-[1.6rem]" />
      <div className="nx-glass h-40 rounded-[1.6rem]" />
    </div>
  );
}
