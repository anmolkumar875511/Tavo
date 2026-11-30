import { Logo } from './Logo.jsx';
import { RouteArt } from './RouteArt.jsx';

export function AuthShell({ title, subtitle, footer, children }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between bg-accent-soft p-12 lg:flex">
        <Logo className="text-3xl" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-16 py-24">
          <RouteArt />
        </div>
        <p className="relative max-w-xs text-lg font-medium leading-snug text-accent-strong">
          Plan trips together.
        </p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 text-2xl lg:hidden" />
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </section>
    </main>
  );
}
