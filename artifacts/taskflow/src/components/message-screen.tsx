import type { ReactNode } from 'react';

import { Brand } from '@/components/brand';

/** Full-page note used for sign-out, errors and pages that do not exist. */
export function MessageScreen({
  title,
  children,
  actions,
  testId,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  testId?: string;
}) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-12" data-testid={testId}>
      <div className="w-full max-w-md">
        <div className="ml-6 inline-block rounded-t-xl bg-card px-5 pb-1 pt-3">
          <Brand className="text-lg" />
        </div>
        <div className="rounded-2xl bg-card p-6 shadow-sheet sm:p-8">
          <h1 className="text-balance font-serif text-2xl leading-tight">{title}</h1>
          <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>
          {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
        </div>
      </div>
    </main>
  );
}

export function SplashScreen() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center" role="status">
      <Brand className="animate-pulse text-2xl" />
      <span className="sr-only">Opening TaskFlow</span>
    </div>
  );
}
