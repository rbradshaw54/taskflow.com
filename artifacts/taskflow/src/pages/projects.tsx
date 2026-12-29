import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListProjectsQueryKey,
  getListTasksQueryKey,
  useCreateProject,
  useDeleteProject,
  useListProjects,
  useListTasks,
  useRenameProject,
  type ProjectNameKind,
} from '@workspace/api-client-react';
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
import { namesInUse, plural } from '@/lib/tasks';

export default function ProjectsPage() {
  usePageTitle('Projects, areas, resources and archives | TaskFlow');
  const qc = useQueryClient();
  const tasks = useListTasks();
  const saved = useListProjects();
  const create = useCreateProject();
  const rename = useRenameProject();
  const remove = useDeleteProject();

  const [newName, setNewName] = useState('');
  const [kind, setKind] = useState<ProjectNameKind>('project');
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const busy = create.isPending || rename.isPending || remove.isPending;

  const names = useMemo(() => namesInUse(tasks.data ?? [], saved.data), [tasks.data, saved.data]);
  const all = [...names.projects, ...names.areas, ...names.resources, ...names.archives, ...names.other];
  const count = (name: string) => (tasks.data ?? []).filter((t) => t.project.trim() === name).length;

  async function run(action: () => Promise<unknown>, done: string) {
    try {
      await action();
      await Promise.all([
        qc.invalidateQueries({ queryKey: getListProjectsQueryKey() }),
        qc.invalidateQueries({ queryKey: getListTasksQueryKey() }),
      ]);
      toast.success(done);
      return true;
    } catch (err) {
      toast.error('That change was not saved', { description: errorReason(err) });
      return false;
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name || busy) return;
    if (all.includes(name) && saved.data?.some((s) => s.name === name)) {
      toast.error('That name is already in your list');
      return;
    }
    if (await run(() => create.mutateAsync({ data: { name, kind } }), `Added ${name}`)) setNewName('');
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    if (!renaming || busy) return;
    const { from } = renaming;
    const to = renaming.to.trim();
    if (!to) return;
    if (await run(() => rename.mutateAsync({ data: { from, to } }), 'Name updated')) setRenaming(null);
  }

  const groups = [
    ['Projects', names.projects],
    ['Areas', names.areas],
    ['Resources', names.resources],
    ['Archives', names.archives],
    ['Other names', names.other],
  ] as const;
  const error = tasks.error ?? saved.error;

  return (
    <>
      <PageHeading title="Projects, areas, resources and archives">
        These are the names in the dropdown on your tasks. Renaming or deleting one never deletes a task.
      </PageHeading>

      {!tasks.data || !saved.data ? (
        <div className="rounded-2xl bg-card p-6 shadow-sheet" role="status">
          {error ? (
            <>
              <p>We could not load your list. {errorReason(error)}</p>
              <Button className="mt-4" onClick={() => { void tasks.refetch(); void saved.refetch(); }}>Try again</Button>
            </>
          ) : (
            'Loading your list'
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-card p-5 shadow-sheet sm:p-8">
          <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={1000}
              aria-label="New name"
              placeholder="New name"
              className="field sm:flex-1"
              data-testid="input-new-name"
            />
            <select value={kind} onChange={(e) => setKind(e.target.value as ProjectNameKind)} aria-label="Type" className="field sm:!w-auto" data-testid="select-new-kind">
              <option value="project">Project</option>
              <option value="area">Area</option>
              <option value="resource">Resource</option>
              <option value="archive">Archive</option>
            </select>
            <Button type="submit" disabled={busy || !newName.trim()} data-testid="button-add-name">Add</Button>
          </form>

          {all.length === 0 ? <p className="mt-6 text-muted-foreground">No names yet. Add your first one above.</p> : null}

          {groups.map(([title, list]) =>
            list.length === 0 ? null : (
              <section key={title} className="mt-8">
                <h2 className="font-serif text-xl">{title}</h2>
                <ul className="mt-2 divide-y border-y">
                  {list.map((name) => (
                    <li key={name} className="py-3">
                      {renaming?.from === name ? (
                        <form onSubmit={saveName}>
                          <div className="flex flex-wrap gap-2">
                            <input
                              autoFocus
                              value={renaming.to}
                              onChange={(e) => setRenaming({ from: name, to: e.target.value })}
                              onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
                              maxLength={1000}
                              aria-label={`New name for ${name}`}
                              className="field min-w-0 flex-1"
                              data-testid="input-rename"
                            />
                            <Button type="submit" disabled={busy || !renaming.to.trim()}>Save</Button>
                            <Button type="button" variant="outline" onClick={() => setRenaming(null)} disabled={busy}>Cancel</Button>
                          </div>
                          {renaming.to.trim() !== name && all.includes(renaming.to.trim()) ? (
                            <p className="mt-2 text-sm font-medium">That name already exists. Saving will combine the two.</p>
                          ) : null}
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="min-w-0 flex-1 break-words">
                            <span className="font-semibold">{name}</span>{' '}
                            <span className="text-sm text-muted-foreground">{plural(count(name), 'task')}</span>
                          </p>
                          <Button variant="outline" onClick={() => setRenaming({ from: name, to: name })} disabled={busy} aria-label={`Rename ${name}`}>Rename</Button>
                          <Button variant="outline" className="text-late-foreground" onClick={() => setDeleting(name)} disabled={busy} aria-label={`Delete ${name}`}>Delete</Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words">Delete {deleting}?</AlertDialogTitle>
            <AlertDialogDescription>
              The name is removed from your list and from {plural(count(deleting ?? ''), 'task')}, including done and
              archived ones. The tasks themselves are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground border-destructive-border"
              onClick={() => {
                const name = deleting!;
                void run(() => remove.mutateAsync({ data: { name } }), `Deleted ${name}`);
              }}
              data-testid="button-confirm-delete-name"
            >
              Delete name
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
