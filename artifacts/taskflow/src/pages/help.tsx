import { Link } from 'wouter';

import { PageHeading } from '@/components/app-shell';
import { usePageTitle } from '@/hooks/use-page-title';
import { BUCKETS } from '@/lib/tasks';
import { cn } from '@/lib/utils';

const SHORTCUTS = [
  ['N', 'Write a new task'],
  ['/', 'Search'],
  ['Enter', 'Add the task you are writing'],
  ['Esc', 'Stop editing a task'],
];

export default function HelpPage() {
  usePageTitle('Help | TaskFlow');
  return (
    <>
      <PageHeading title="How it works">
        Write things down as they come. Sort them when you have a minute.
      </PageHeading>

      <section className="rounded-2xl bg-card p-6 shadow-sheet sm:p-8">
        <h2 className="font-serif text-2xl">Five places for a task</h2>
        <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
          This way of sorting is called PARA. Every new task starts in the Inbox. If you never move it, that is fine too.
        </p>
        <dl className="mt-5 divide-y border-t">
          {BUCKETS.map((b) => (
            <div key={b.value} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt className="flex items-center gap-2.5 text-lg font-semibold">
                <span className={cn('size-3 rounded-[3px]', b.dot)} aria-hidden="true" />
                {b.label}
              </dt>
              <dd className="leading-relaxed text-muted-foreground">{b.hint}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 grid gap-10 px-1 md:grid-cols-[2fr_3fr] md:gap-14">
        <section>
          <h2 className="font-serif text-2xl">Keyboard shortcuts</h2>
          <dl className="mt-4 space-y-3">
            {SHORTCUTS.map(([key, what]) => (
              <div key={key} className="flex items-center gap-4">
                <dt className="w-16 shrink-0">
                  <kbd className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border-b-2 border-input/50 bg-card px-2.5 font-mono text-sm">
                    {key}
                  </kbd>
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Moving from the old TaskFlow page</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed marker:font-semibold">
            <li>
              Open the old page in the browser where you always used it. Your old tasks live in that browser only.
            </li>
            <li>
              Click <strong>Admin</strong>, then <strong>Export Backup (.json)</strong>. A file is saved to your downloads.
            </li>
            <li>
              Come back here, open{' '}
              <Link href="/backup" className="font-semibold text-primary underline underline-offset-4" data-testid="link-help-backup">
                Backup and data
              </Link>{' '}
              and choose that file.
            </li>
            <li>
              Pick <strong>Add to my list</strong>. Check that everything is there before you delete the old page.
            </li>
          </ol>
        </section>
      </div>
    </>
  );
}
