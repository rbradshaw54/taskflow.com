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

const EXAMPLE = `[
  {
    "title": "Renew car insurance",
    "para_category": "20_Areas",
    "priority": "High",
    "dueDate": "2027-01-15"
  },
  {
    "title": "Signed lease",
    "delegatedTo": "Marta",
    "notes": "Sent to her on Monday"
  }
]`;

const FIELDS = [
  ['title', 'Required. Up to 1,000 characters.'],
  ['status', 'Doing or Done. If left out: Doing.'],
  ['para_category', '00_Inbox, 10_Projects, 20_Areas, 30_Resources or 40_Archives. If left out: 00_Inbox.'],
  ['priority', 'High, Medium or Low. If left out: Medium.'],
  ['dueDate', 'Year-month-day, such as 2027-01-15. Other date styles are left blank.'],
  ['project', 'Project or area name.'],
  ['url', 'Web link or folder path. In a Windows path, type each backslash twice.'],
  ['delegatedTo', 'Who you are waiting on.'],
  ['contactName, contactEmail, contactPhone', 'Contact details.'],
  ['notes', 'Any longer text.'],
  ['pinned, onHold', 'true or false, without quotes. If left out: false.'],
  ['id', 'Leave out for new tasks. Exported files include it.'],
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

      <section className="mt-10 rounded-2xl bg-card p-6 shadow-sheet sm:p-8">
        <h2 className="font-serif text-2xl">Import file format</h2>
        <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
          Import reads <strong>.json</strong> files, not CSV or Excel files. A file exported from TaskFlow is already in
          the right format. To write your own, copy this example into a plain text editor and save it with a name ending
          in .json.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-secondary p-4 font-mono text-sm" data-testid="text-import-example">
          {EXAMPLE}
        </pre>
        <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
          Only the title is required. Spell names and values exactly as shown, including capital letters. Entries without
          a title are skipped. One file can hold up to 5,000 tasks.
        </p>
        <dl className="mt-4 divide-y border-t">
          {FIELDS.map(([name, what]) => (
            <div key={name} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="break-words font-mono text-sm font-semibold">{name}</dt>
              <dd className="leading-relaxed text-muted-foreground">{what}</dd>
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
