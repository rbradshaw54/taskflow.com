import { useRef, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListTasksQueryKey,
  useClearTasks,
  useImportTasks,
  useListTasks,
  type ImportInputMode,
} from '@workspace/api-client-react';
import { Download, FileJson, FolderInput, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { PageHeading } from '@/components/app-shell';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/use-page-title';
import { errorReason } from '@/lib/errors';
import { localDateStamp, plural, readBackupItem, toInput } from '@/lib/tasks';

const MAX_IMPORT = 5000;

interface PickedFile {
  name: string;
  tasks: Record<string, unknown>[];
  unreadable: number;
}

export default function BackupPage() {
  usePageTitle('Backup and data | TaskFlow');
  const qc = useQueryClient();
  const { data: tasks, error, refetch, isFetching } = useListTasks();
  const importTasks = useImportTasks();
  const clearTasks = useClearTasks();
  const fileRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<PickedFile | null>(null);
  const [fileProblem, setFileProblem] = useState('');
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [asking, setAsking] = useState<'replace' | 'clear' | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
  const busy = importTasks.isPending || clearTasks.isPending;

  function exportTasks() {
    if (!tasks) return;
    const name = `taskflow-backup-${localDateStamp()}.json`;
    const rows = tasks.map((t) => ({ id: t.id, ...toInput(t) }));
    const href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
    toast.success(`${plural(tasks.length, 'task')} exported`, { description: name });
  }

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPicked(null);
    setResult(null);
    setFileProblem('');
    const fail = (why: string) => {
      setFileProblem(why);
      toast.error('That file cannot be imported', { description: why });
    };
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      fail('It could not be read. Please choose a .json file exported from TaskFlow.');
      return;
    }
    // Accept a bare list, or an object that holds the list under "tasks".
    const list = Array.isArray(parsed) ? parsed : (parsed as { tasks?: unknown } | null)?.tasks;
    if (!Array.isArray(list)) {
      fail('It does not contain a list of tasks. Please choose a file exported from TaskFlow.');
      return;
    }
    const good = list.map(readBackupItem).filter((t) => t !== null);
    if (good.length === 0) {
      fail('There are no tasks in this file.');
    } else if (good.length > MAX_IMPORT) {
      fail(`It has ${plural(good.length, 'task')}. You can import up to ${MAX_IMPORT.toLocaleString()} at a time.`);
    } else {
      setPicked({ name: file.name, tasks: good, unreadable: list.length - good.length });
    }
  }

  async function runImport(mode: ImportInputMode) {
    if (!picked) return;
    try {
      const done = await importTasks.mutateAsync({ data: { mode, tasks: picked.tasks } });
      const totals = { imported: done.imported, skipped: done.skipped + picked.unreadable };
      setResult(totals);
      setPicked(null);
      toast.success(`${plural(totals.imported, 'task')} imported`);
      void refresh();
    } catch (err) {
      toast.error('The import did not go through', {
        description: `${errorReason(err)} Your file is still selected.`,
      });
    }
  }

  async function runClear() {
    try {
      await clearTasks.mutateAsync();
      qc.setQueryData(getListTasksQueryKey(), []);
      toast.success('Your list is now empty');
      void refresh();
    } catch (err) {
      toast.error('Your tasks were not deleted', { description: errorReason(err) });
    }
  }

  return (
    <>
      <PageHeading title="Backup and data">
        Save a copy of your tasks, bring in tasks from a file, or start over.
      </PageHeading>

      {!tasks && error ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-late p-5 text-late-foreground" role="alert">
          <p>We could not load your tasks, so exporting is not possible yet. {errorReason(error)}</p>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching} data-testid="button-retry-backup">
            Try again
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl bg-card shadow-sheet">
        <section className="flex flex-col gap-5 bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-md">
            <h2 className="font-serif text-2xl">Save a copy</h2>
            <p className="mt-2 leading-relaxed text-primary-foreground/85" data-testid="text-export-count">
              {tasks
                ? tasks.length === 0
                  ? 'Your list is empty, so there is nothing to save yet.'
                  : `Download all ${plural(tasks.length, 'task')} as one file. Keep it somewhere safe.`
                : 'Download all your tasks as one file. Keep it somewhere safe.'}
            </p>
          </div>
          <Button
            size="lg"
            onClick={exportTasks}
            disabled={!tasks || tasks.length === 0}
            className="shrink-0 border-transparent bg-accent text-accent-foreground"
            data-testid="button-export"
          >
            <Download aria-hidden="true" />
            Export my tasks
          </Button>
        </section>

        <section className="border-b p-6 sm:p-8">
          <h2 className="font-serif text-2xl">Bring tasks in</h2>
          <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
            Choose a backup file from TaskFlow. Files from the old TaskFlow page work too. Nothing changes until you
            decide what to do with it.
          </p>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={pickFile} className="hidden" aria-label="Backup file" data-testid="input-import-file" />

          {picked ? (
            <div className="mt-5 rounded-xl bg-secondary p-5" data-testid="panel-import-choice">
              <p className="flex items-start gap-2.5 text-lg font-semibold">
                <FileJson className="mt-1 size-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words" data-testid="text-import-found">
                  Found {plural(picked.tasks.length, 'task')} in {picked.name}
                </span>
              </p>
              {picked.unreadable > 0 ? (
                <p className="mt-1 text-muted-foreground">
                  {plural(picked.unreadable, 'entry', 'entries')} had no title and will be skipped.
                </p>
              ) : null}
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <Button onClick={() => void runImport('merge')} disabled={busy} className="w-full" data-testid="button-import-merge">
                    Add to my list
                  </Button>
                  <p className="mt-2 text-sm text-muted-foreground">Keeps the tasks you have now and adds these.</p>
                </div>
                <div>
                  <Button
                    variant="outline"
                    onClick={() => (tasks && tasks.length === 0 ? void runImport('replace') : setAsking('replace'))}
                    disabled={busy}
                    className="w-full"
                    data-testid="button-import-replace"
                  >
                    Replace my list
                  </Button>
                  <p className="mt-2 text-sm text-muted-foreground">Removes the tasks you have now and uses these instead.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPicked(null)}
                disabled={busy}
                className="mt-3 min-h-10 font-medium underline underline-offset-4"
                data-testid="button-import-cancel"
              >
                {importTasks.isPending ? 'Importing' : 'Cancel'}
              </button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy} className="mt-5" data-testid="button-choose-file">
              <FolderInput aria-hidden="true" />
              Choose a file
            </Button>
          )}

          {fileProblem ? (
            <p className="mt-4 font-medium text-late-foreground" role="alert" data-testid="text-import-error">
              {fileProblem}
            </p>
          ) : null}
          {result ? (
            <p className="mt-4 font-medium" role="status" data-testid="text-import-result">
              {plural(result.imported, 'task')} imported, {result.skipped.toLocaleString()} skipped.
            </p>
          ) : null}
        </section>

        <section className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-md">
            <h2 className="font-serif text-xl">Start over</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Delete every task in your list, including done and archived ones. Export a copy first if you might want
              them later.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => setAsking('clear')}
            disabled={busy || !tasks || tasks.length === 0}
            className="shrink-0 text-late-foreground"
            data-testid="button-clear-all"
          >
            <Trash2 aria-hidden="true" />
            {clearTasks.isPending ? 'Deleting' : 'Delete all tasks'}
          </Button>
        </section>
      </div>

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {asking === 'replace' ? 'Replace your whole list?' : 'Delete all your tasks?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {asking === 'replace'
                ? `${tasks ? `Your current ${plural(tasks.length, 'task')}` : 'Your current tasks'} will be removed and the ${plural(picked?.tasks.length ?? 0, 'task')} from the file will take their place.`
                : `This removes ${plural(tasks?.length ?? 0, 'task')} for good.`}{' '}
              This cannot be undone, so it is a good idea to export a copy first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Button variant="secondary" onClick={exportTasks} disabled={!tasks || tasks.length === 0} data-testid="button-export-first">
            <Download aria-hidden="true" />
            Export a copy first
          </Button>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-confirm-cancel">Keep my tasks</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground border-destructive-border"
              onClick={() => void (asking === 'replace' ? runImport('replace') : runClear())}
              data-testid="button-confirm-yes"
            >
              {asking === 'replace' ? 'Replace my list' : 'Delete everything'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
