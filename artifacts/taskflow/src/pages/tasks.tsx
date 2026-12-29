import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useListProjects,
  useListTasks,
  type Me,
  type Task,
  type TaskInput,
  type TaskParaCategory,
  type TaskPriority,
} from '@workspace/api-client-react';
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';

import { TaskForm } from '@/components/task-form';
import { TaskRow } from '@/components/task-row';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTaskActions } from '@/hooks/use-task-actions';
import { useToday } from '@/hooks/use-today';
import { errorReason } from '@/lib/errors';
import {
  BUCKETS,
  PRIORITIES,
  VIEWS,
  blankTask,
  bucketOf,
  compareTasks,
  glanceOf,
  inView,
  isWaiting,
  matchesSearch,
  namesInUse,
  sameInput,
  toInput,
  type Glance,
  type View,
} from '@/lib/tasks';
import { cn } from '@/lib/utils';

type Bucket = 'ALL' | TaskParaCategory;
type Priority = 'ALL' | TaskPriority;

const GLANCE_LABEL: Record<Glance, string> = {
  overdue: 'overdue tasks',
  soon: 'tasks due soon',
  waiting: 'tasks waiting on others',
};

const draftKey = (userId: string) => `taskflow-draft-${userId}`;

function readDraft(userId: string): TaskInput {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey(userId)) ?? 'null');
    return saved ? { ...blankTask(), ...saved } : blankTask();
  } catch {
    return blankTask();
  }
}

function saveDraft(userId: string, draft: TaskInput) {
  try {
    if (sameInput(draft, blankTask())) sessionStorage.removeItem(draftKey(userId));
    else sessionStorage.setItem(draftKey(userId), JSON.stringify(draft));
  } catch {
    // Storage can be switched off; the form itself still holds the text.
  }
}

export default function TasksPage({ me }: { me: Me }) {
  usePageTitle('Tasks | TaskFlow');
  const day = useToday();
  const { data, error, isFetching, refetch } = useListTasks();
  const actions = useTaskActions();

  const [view, setView] = useState<View>('active');
  const [bucket, setBucket] = useState<Bucket>('ALL');
  const [priority, setPriority] = useState<Priority>('ALL');
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [glance, setGlance] = useState<Glance | null>(null);
  const [waitingOpen, setWaitingOpen] = useState(true);
  const [firstDraft] = useState(() => readDraft(me.id));

  const [editing, setEditing] = useState<{ task: Task; start: TaskInput } | null>(null);
  const editDraft = useRef<TaskInput | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const captureBox = useRef<HTMLDivElement>(null);
  const [captureAway, setCaptureAway] = useState(false);

  const editingId = editing?.task.id ?? null;
  const tasks = useMemo(() => data ?? [], [data]);

  const { data: savedNames } = useListProjects();
  const names = useMemo(() => namesInUse(tasks, savedNames), [tasks, savedNames]);
  const showNames = bucket === '10_Projects' || bucket === '20_Areas' || bucket === '30_Resources' || bucket === '40_Archives';

  const { counts, bucketCounts, nameCounts, mine, waiting, total } = useMemo(() => {
    const nameCounts = new Map<string, number>();
    if (name) nameCounts.set(name, 0);
    const counts = { overdue: 0, soon: 0, waiting: 0 };
    const bucketCounts: Record<string, number> = { ALL: 0 };
    const shown: Task[] = [];
    for (const t of tasks) {
      const g = glanceOf(t);
      if (g.overdue) counts.overdue++;
      if (g.soon) counts.soon++;
      if (g.waiting) counts.waiting++;
      const fits =
        inView(t, view) &&
        (priority === 'ALL' || t.priority === priority) &&
        matchesSearch(t, query) &&
        (!glance || g[glance]);
      if (fits) {
        bucketCounts.ALL++;
        bucketCounts[t.para_category] = (bucketCounts[t.para_category] ?? 0) + 1;
      }
      const inBucket = bucket === 'ALL' || t.para_category === bucket;
      const own = t.project.trim();
      if (fits && inBucket && own) nameCounts.set(own, (nameCounts.get(own) ?? 0) + 1);
      // A task being edited stays put, whatever the filters say.
      if ((fits && inBucket && (!name || own === name)) || t.id === editingId) shown.push(t);
    }
    shown.sort(compareTasks);
    return {
      counts,
      bucketCounts,
      nameCounts: [...nameCounts].sort(([a], [b]) => a.localeCompare(b)),
      mine: shown.filter((t) => !isWaiting(t)),
      waiting: shown.filter(isWaiting),
      total: shown.length,
    };
    // `day` is here so due dates are worked out again after midnight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, view, bucket, priority, name, query, glance, editingId, day]);

  const filtered = name !== '' || bucket !== 'ALL' || priority !== 'ALL' || query.trim() !== '' || glance !== null;

  function clearFilters() {
    setBucket('ALL');
    setName('');
    setPriority('ALL');
    setQuery('');
    setGlance(null);
  }

  function pickGlance(next: Glance) {
    const turnOff = glance === next;
    clearFilters();
    setView('active');
    setGlance(turnOff ? null : next);
  }

  const isDirty = () =>
    editing !== null && editDraft.current !== null && !sameInput(editDraft.current, toInput(editing.task));

  function openEdit(task: Task, start = toInput(task)) {
    if (isDirty()) {
      toast('Finish the task you are editing first', {
        description: 'Save it or cancel, then open the next one.',
      });
      document.querySelector('[data-testid="form-edit"]')?.scrollIntoView({ block: 'center' });
      return;
    }
    editDraft.current = start;
    setEditing({ task, start });
  }
  const openEditRef = useRef(openEdit);
  openEditRef.current = openEdit;

  function closeEdit() {
    if (!editing) return;
    const { task } = editing;
    const draft = editDraft.current;
    if (draft && isDirty()) {
      toast('Changes not saved', {
        description: task.title,
        duration: 10_000,
        action: { label: 'Bring back', onClick: () => openEditRef.current(task, draft) },
      });
    }
    editDraft.current = null;
    setEditing(null);
  }
  const closeEditRef = useRef(closeEdit);
  closeEditRef.current = closeEdit;

  async function saveEdit(input: TaskInput) {
    if (!editing) return false;
    const ok = await actions.update(editing.task, input, 'Your changes were not saved');
    if (ok) {
      editDraft.current = null;
      setEditing(null);
      toast.success('Task updated');
    }
    return ok;
  }

  async function addTask(input: TaskInput) {
    const saved = await actions.create(input);
    if (!saved) return false;
    const hidden =
      !inView(saved, view) ||
      (bucket !== 'ALL' && saved.para_category !== bucket) ||
      (priority !== 'ALL' && saved.priority !== priority) ||
      (name !== '' && saved.project.trim() !== name) ||
      !matchesSearch(saved, query) ||
      (glance !== null && !glanceOf(saved)[glance]);
    toast.success(`Added to ${bucketOf(saved.para_category).label}`, {
      duration: hidden ? 8000 : 2500,
      ...(hidden
        ? {
            description: 'Your current filters are hiding it.',
            action: {
              label: 'Show it',
              onClick: () => {
                clearFilters();
                setView('active');
              },
            },
          }
        : {}),
    });
    return true;
  }

  function focusCapture() {
    captureBox.current?.scrollIntoView({ block: 'center' });
    captureRef.current?.focus();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape') {
        closeEditRef.current();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="menu"], [role="alertdialog"]')) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        focusCapture();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const box = captureBox.current;
    if (!box) return;
    const watcher = new IntersectionObserver(([entry]) => setCaptureAway(!entry.isIntersecting));
    watcher.observe(box);
    return () => watcher.disconnect();
  }, []);

  const renderTask = (t: Task) => (
    <li key={t.id}>
      {editing && t.id === editing.task.id ? (
        <TaskForm
          mode="edit"
          names={names}
          initial={editing.start}
          onSubmit={saveEdit}
          onDraftChange={(d) => {
            editDraft.current = d;
          }}
          onCancel={closeEdit}
        />
      ) : (
        <TaskRow task={t} actions={actions} onEdit={openEdit} />
      )}
    </li>
  );

  const showWaiting = waitingOpen || waiting.some((t) => t.id === editingId);

  return (
    <>
      <div className="mb-5 px-1">
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </h1>
        {data ? (
          <div className="mt-2 flex min-h-10 flex-wrap items-center gap-x-1 gap-y-1 text-base" data-testid="text-glance">
            {counts.overdue + counts.soon + counts.waiting === 0 ? (
              <p className="text-muted-foreground">Nothing overdue, nothing due soon, nobody to chase.</p>
            ) : (
              <>
                <GlanceButton n={counts.overdue} label="overdue" active={glance === 'overdue'} onClick={() => pickGlance('overdue')} tone="late" />
                <GlanceButton n={counts.soon} label="due soon" active={glance === 'soon'} onClick={() => pickGlance('soon')} tone="soon" />
                <GlanceButton n={counts.waiting} label="waiting on others" active={glance === 'waiting'} onClick={() => pickGlance('waiting')} />
              </>
            )}
          </div>
        ) : (
          <div className="mt-2 flex h-10 items-center">
            {error ? null : <Skeleton className="h-5 w-64 max-w-full bg-felt" />}
          </div>
        )}
      </div>

      <div ref={captureBox}>
        <TaskForm
          mode="capture"
          names={names}
          initial={firstDraft}
          onSubmit={addTask}
          onDraftChange={(d) => saveDraft(me.id, d)}
          titleRef={captureRef}
        />
      </div>

      <section aria-label="Your tasks" className="mt-8">
        <div
          role="group"
          aria-label="Show tasks from"
          className="no-scrollbar -mx-3 flex items-end gap-1 overflow-x-auto px-5 pt-1 sm:mx-0 sm:px-4"
        >
          {[{ value: 'ALL' as Bucket, label: 'All', dot: '' }, ...BUCKETS].map((b) => {
            const on = bucket === b.value;
            return (
              <button
                key={b.value}
                type="button"
                aria-pressed={on}
                onClick={(e) => {
                  setBucket(b.value);
                  setName('');
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
                }}
                data-testid={`tab-bucket-${b.value}`}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-t-xl px-3.5 text-[0.9375rem] font-medium transition-colors -outline-offset-2 focus-visible:-outline-offset-2',
                  on ? 'min-h-12 bg-card font-semibold text-foreground' : 'min-h-11 bg-felt text-foreground/80 hover:bg-secondary',
                )}
              >
                {b.dot ? <span className={cn('size-2.5 rounded-[3px]', b.dot)} aria-hidden="true" /> : null}
                {b.label}
                {data ? <span className="text-sm font-normal tabular-nums text-muted-foreground">{bucketCounts[b.value] ?? 0}</span> : null}
              </button>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-2xl bg-card shadow-sheet">
          <div className="flex flex-col gap-3 border-b p-3 sm:p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    if (query) setQuery('');
                    else e.currentTarget.blur();
                  }
                }}
                aria-label="Search tasks"
                placeholder="Search tasks, people and notes"
                className="field !pl-10 !pr-11"
                data-testid="input-search"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  data-testid="button-clear-search"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div role="group" aria-label="View" className="-ml-1 flex">
                {VIEWS.map((v) => (
                  <button
                    key={v.value}
                    type="button"
                    aria-pressed={view === v.value}
                    onClick={() => {
                      setView(v.value);
                      if (v.value !== 'active') setGlance(null);
                    }}
                    data-testid={`button-view-${v.value}`}
                    className={cn(
                      'min-h-10 rounded-lg px-3 text-[0.9375rem] transition-colors',
                      view === v.value ? 'bg-primary font-semibold text-primary-foreground' : 'font-medium text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[0.9375rem] text-muted-foreground">
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="field !w-auto !py-1"
                  data-testid="select-priority-filter"
                >
                  <option value="ALL">All</option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>
            {showNames && nameCounts.length > 0 ? (
              <div role="group" aria-label={bucket === '10_Projects' ? 'Project' : bucket === '20_Areas' ? 'Area' : bucket === '30_Resources' ? 'Resource' : 'Archive'} className="flex flex-wrap gap-2">
                {[['', 'All'] as const, ...nameCounts.map(([n, c]) => [n, `${n} (${c})`] as const)].map(([value, label]) => (
                  <button
                    key={value || 'all'}
                    type="button"
                    aria-pressed={name === value}
                    onClick={() => setName(value)}
                    className={cn(
                      'min-h-9 max-w-full break-words rounded-full px-3 text-sm font-medium',
                      name === value ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-felt',
                    )}
                    data-testid="button-name-filter"
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
            {glance ? (
              <p className="flex flex-wrap items-center gap-x-2 text-[0.9375rem]">
                Showing only {GLANCE_LABEL[glance]}.
                <button type="button" onClick={() => setGlance(null)} className="min-h-8 font-semibold text-primary underline underline-offset-4" data-testid="button-clear-glance">
                  Show everything
                </button>
              </p>
            ) : null}
          </div>

          {!data ? (
            error ? (
              <div className="px-6 py-14 text-center" data-testid="status-load-error">
                <h2 className="font-serif text-xl">We could not load your tasks</h2>
                <p className="mx-auto mt-2 max-w-sm text-muted-foreground">{errorReason(error)}</p>
                <Button className="mt-5" onClick={() => void refetch()} disabled={isFetching} data-testid="button-retry-tasks">
                  {isFetching ? 'Trying again' : 'Try again'}
                </Button>
              </div>
            ) : (
              <ListSkeleton />
            )
          ) : (
            <>
              {mine.length > 0 ? <ul className="divide-y">{mine.map(renderTask)}</ul> : null}

              {total === 0 ? (
                <EmptyList
                  hasTasks={tasks.length > 0}
                  filtered={filtered}
                  view={view}
                  archives={bucket === 'ALL' ? false : bucket === '40_Archives'}
                  onClear={clearFilters}
                  onShowDone={() => setView('done')}
                  onAdd={focusCapture}
                />
              ) : mine.length === 0 ? (
                <p className="px-5 py-6 text-muted-foreground">Nothing here is on you. The rest is with other people.</p>
              ) : null}

              {waiting.length > 0 ? (
                <div className="border-t-8 border-background">
                  <button
                    type="button"
                    onClick={() => setWaitingOpen((o) => !o)}
                    aria-expanded={showWaiting}
                    aria-controls="waiting-list"
                    className="flex min-h-14 w-full items-center gap-3 px-4 text-left -outline-offset-2 hover:bg-muted focus-visible:-outline-offset-2 sm:px-6"
                    data-testid="button-toggle-waiting"
                  >
                    <ChevronDown className={cn('size-5 transition-transform', !showWaiting && '-rotate-90')} aria-hidden="true" />
                    <span className="font-serif text-lg">Delegated / Waiting on</span>
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-sm font-semibold tabular-nums" data-testid="text-waiting-count">
                      {waiting.length}
                    </span>
                  </button>
                  {showWaiting ? (
                    <ul id="waiting-list" className="divide-y border-t">
                      {waiting.map(renderTask)}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      {captureAway ? (
        <Button
          size="lg"
          onClick={focusCapture}
          className="!fixed bottom-5 right-4 !z-30 shadow-lg md:hidden"
          data-testid="button-jump-to-capture"
        >
          <Plus aria-hidden="true" />
          New task
        </Button>
      ) : null}
    </>
  );
}

function GlanceButton({ n, label, active, onClick, tone }: { n: number; label: string; active: boolean; onClick: () => void; tone?: 'late' | 'soon' }) {
  if (n === 0) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={`button-glance-${label.replace(/\s/g, '-')}`}
      className={cn(
        'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 transition-colors first:-ml-2.5',
        active ? 'bg-card font-semibold' : 'hover:bg-felt',
      )}
    >
      <span
        className={cn(
          'rounded-md px-1.5 font-semibold tabular-nums',
          tone === 'late' && 'bg-late text-late-foreground',
          tone === 'soon' && 'bg-warn text-warn-foreground',
          !tone && 'bg-felt',
        )}
      >
        {n}
      </span>
      {label}
    </button>
  );
}

function ListSkeleton() {
  return (
    <div role="status" className="divide-y">
      <span className="sr-only">Loading your tasks</span>
      {['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3'].map((w) => (
        <div key={w} className="flex gap-4 px-5 py-5">
          <Skeleton className="size-6 shrink-0 rounded-full bg-secondary" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className={cn('h-5 bg-secondary', w)} />
            <Skeleton className="h-4 w-1/4 bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyList({
  hasTasks,
  filtered,
  view,
  archives,
  onClear,
  onShowDone,
  onAdd,
}: {
  hasTasks: boolean;
  filtered: boolean;
  view: View;
  archives: boolean;
  onClear: () => void;
  onShowDone: () => void;
  onAdd: () => void;
}) {
  let title = 'Your desk is clear';
  let body = 'Write down the first thing on your mind. You can sort it out later.';
  let action = { label: 'Add a task', run: onAdd };

  if (archives && view !== 'done') {
    title = 'Archived tasks are under Done';
    body = 'When you archive a task it is marked as done and kept here for later.';
    action = { label: 'Show archived tasks', run: onShowDone };
  } else if (filtered) {
    title = 'Nothing matches';
    body = 'Try other words, or clear the filters to see the whole list again.';
    action = { label: 'Clear filters', run: onClear };
  } else if (view === 'pinned') {
    title = 'Nothing pinned';
    body = 'Pin the few tasks you want to keep at the top of the list.';
  } else if (view === 'onHold') {
    title = 'Nothing on hold';
    body = 'Put a task on hold when it has to wait. It will be kept here until you resume it.';
  } else if (view === 'done') {
    title = 'Nothing finished yet';
    body = 'Tasks you tick off are kept here, so you can always look back.';
  } else if (hasTasks) {
    title = 'All done';
    body = 'There is nothing left on your active list. Enjoy it.';
  }

  return (
    <div className="px-6 py-14 text-center" data-testid="status-empty">
      <svg viewBox="0 0 120 72" className="mx-auto mb-5 h-[4.5rem]" aria-hidden="true">
        <path d="M14 20a6 6 0 0 1 6-6h22l7 8h51a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" className="fill-felt" />
        <rect x="24" y="6" width="72" height="48" rx="4" className="fill-card stroke-input" strokeWidth="1.5" />
        <path d="M34 20h38M34 30h24" className="stroke-border" strokeWidth="3" strokeLinecap="round" />
        <path d="M14 38h92v24a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" className="fill-primary" />
        <path d="m52 53 6 5 11-11" fill="none" className="stroke-accent" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h2 className="font-serif text-xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted-foreground">{body}</p>
      <Button variant="outline" className="mt-5" onClick={action.run} data-testid="button-empty-action">
        {action.label}
      </Button>
    </div>
  );
}
