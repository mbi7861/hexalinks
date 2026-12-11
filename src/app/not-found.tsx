import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center px-6">
        <h1 className="text-[8rem] md:text-[12rem] font-bold text-surface-2 leading-none">404</h1>
        <h2 className="text-2xl md:text-3xl font-semibold text-foreground mt-4 mb-4">
          Page Not Found
        </h2>
        <p className="text-muted mb-8 max-w-md mx-auto">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-8 py-4 bg-foreground hover:bg-accent-dark text-background rounded-full font-medium transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}
