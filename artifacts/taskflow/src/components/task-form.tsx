import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import type { TaskInput, TaskParaCategory, TaskPriority } from '@workspace/api-client-react';
import { ChevronDown, Pencil, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { BUCKETS, PRIORITIES, blankTask, cleanInput, sameInput, type Names } from '@/lib/tasks';
import { cn } from '@/lib/utils';

interface TaskFormProps {
  mode: 'capture' | 'edit';
  initial: TaskInput;
  /** Resolves true once saved. On false the form keeps everything typed. */
  onSubmit: (data: TaskInput) => Promise<boolean>;
  onDraftChange?: (draft: TaskInput) => void;
  onCancel?: () => void;
  titleRef?: RefObject<HTMLInputElement | null>;
  names: Names;
}

const NEW_PROJECT = '__new_project';
const NEW_AREA = '__new_area';
const NEW_RESOURCE = '__new_resource';
const NEW_ARCHIVE = '__new_archive';
const NEW_HOME: Record<string, TaskParaCategory> = {
  [NEW_PROJECT]: '10_Projects',
  [NEW_AREA]: '20_Areas',
  [NEW_RESOURCE]: '30_Resources',
  [NEW_ARCHIVE]: '40_Archives',
};

const hasDetails = (d: TaskInput) => !sameInput({ ...d, title: '' }, blankTask());

export function TaskForm({ mode, initial, onSubmit, onDraftChange, onCancel, titleRef, names }: TaskFormProps) {
  const editing = mode === 'edit';
  const uid = useId();
  const [draft, setDraft] = useState(initial);
  const [open, setOpen] = useState(editing || hasDetails(initial));
  const [saving, setSaving] = useState(false);
  const [missingTitle, setMissingTitle] = useState(false);
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = titleRef ?? ownRef;
  const formRef = useRef<HTMLFormElement>(null);

  const [adding, setAdding] = useState<string | null>(null);
  const known = [...names.projects, ...names.areas, ...names.resources, ...names.archives, ...names.other];
  // A name no task uses yet (being typed, or from a restored draft) is a new one.
  const isNew = adding !== null || (draft.project !== '' && !known.includes(draft.project));

  function pickName(value: string) {
    if (value in NEW_HOME) {
      setAdding(value);
      change({ project: '', para_category: NEW_HOME[value] });
      return;
    }
    setAdding(null);
    const home: TaskParaCategory | null = names.projects.includes(value)
      ? '10_Projects'
      : names.areas.includes(value)
        ? '20_Areas'
        : names.resources.includes(value)
          ? '30_Resources'
          : names.archives.includes(value)
            ? '40_Archives'
            : null;
    // Leave Resources and Archives where the person put them.
    const movable = ['00_Inbox', '10_Projects', '20_Areas'].includes(draft.para_category);
    change({ project: value, ...(home && movable ? { para_category: home } : {}) });
  }

  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  const change = (changes: Partial<TaskInput>) => {
    const next = { ...draft, ...changes };
    setDraft(next);
    onDraftChangeRef.current?.(next);
    if (changes.title) setMissingTitle(false);
  };

  useEffect(() => {
    if (!editing) return;
    formRef.current?.scrollIntoView({ block: 'nearest' });
    ownRef.current?.focus();
  }, [editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const data = cleanInput(draft);
    if (!data.title) {
      setMissingTitle(true);
      inputRef.current?.focus();
      return;
    }
    setSaving(true);
    const ok = await onSubmit(data);
    setSaving(false);
    if (ok && !editing) {
      const blank = blankTask();
      setDraft(blank);
      setAdding(null);
      onDraftChangeRef.current?.(blank);
      setOpen(false);
      inputRef.current?.focus();
    }
  }

  const text = (key: 'url' | 'delegatedTo' | 'contactName' | 'contactEmail' | 'contactPhone', label: string, extra: { placeholder?: string; type?: string; className?: string } = {}) => (
    <Field label={label} htmlFor={`${uid}-${key}`} className={extra.className}>
      <input
        id={`${uid}-${key}`}
        type={extra.type ?? 'text'}
        autoComplete="off"
        value={draft[key]}
        placeholder={extra.placeholder}
        onChange={(e) => change({ [key]: e.target.value })}
        className="field"
        data-testid={`input-${mode}-${key}`}
      />
    </Field>
  );

  const tick = (label: string, checked: boolean, set: (v: boolean) => void, id: string) => (
    <label className="inline-flex min-h-11 items-center gap-2.5 sm:min-h-10">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => set(e.target.checked)}
        className="size-5 accent-primary"
        data-testid={`checkbox-${mode}-${id}`}
      />
      {label}
    </label>
  );

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      aria-label={editing ? 'Edit task' : 'New task'}
      data-testid={`form-${mode}`}
      className={cn(editing ? 'bg-accent/20 p-4 sm:p-5' : 'rounded-2xl bg-card p-2 shadow-sheet')}
    >
      {editing ? (
        <p className="mb-3 flex items-center gap-2 font-semibold" data-testid="status-editing">
          <Pencil className="size-4" aria-hidden="true" />
          You are editing this task
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <label htmlFor={`${uid}-title`} className="sr-only">
          What needs doing?
        </label>
        <input
          id={`${uid}-title`}
          ref={inputRef}
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={1000}
          value={draft.title}
          readOnly={saving}
          placeholder="What needs doing?"
          aria-invalid={missingTitle}
          aria-describedby={missingTitle ? `${uid}-title-error` : undefined}
          onChange={(e) => change({ title: e.target.value })}
          className={
            editing
              ? 'field font-semibold'
              : 'capture-title min-h-12 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring'
          }
          data-testid={`input-${mode}-title`}
        />
        {editing ? null : (
          <Button type="submit" size="lg" disabled={saving} className="shrink-0 px-4 sm:px-5" data-testid="button-add-task">
            <Plus aria-hidden="true" />
            {saving ? 'Adding' : 'Add'}
          </Button>
        )}
      </div>
      {missingTitle ? (
        <p id={`${uid}-title-error`} role="alert" className="px-3 pt-2 text-sm font-medium text-late-foreground">
          Write a few words first, then save.
        </p>
      ) : null}

      {editing ? null : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={`${uid}-details`}
          className="ml-1 mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground"
          data-testid="button-more-details"
        >
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          {open ? 'Fewer details' : 'More details'}
          {!open && hasDetails(draft) ? <span className="text-foreground">(some filled in)</span> : null}
        </button>
      )}

      {open ? (
        <div id={`${uid}-details`} className={cn('grid gap-x-4 gap-y-4 sm:grid-cols-6', editing ? 'mt-4' : 'mt-2 border-t px-3 pb-3 pt-4')}>
          <Field label="Where it belongs" htmlFor={`${uid}-para`} className="sm:col-span-2">
            <select
              id={`${uid}-para`}
              value={draft.para_category}
              onChange={(e) => change({ para_category: e.target.value as TaskParaCategory })}
              className="field"
              data-testid={`select-${mode}-para`}
            >
              {BUCKETS.map((b) => (
                <option key={b.value} value={b.value}>{b.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Priority" htmlFor={`${uid}-priority`} className="sm:col-span-2">
            <select
              id={`${uid}-priority`}
              value={draft.priority}
              onChange={(e) => change({ priority: e.target.value as TaskPriority })}
              className="field"
              data-testid={`select-${mode}-priority`}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Due date" htmlFor={`${uid}-due`} className="sm:col-span-2">
            <input
              id={`${uid}-due`}
              type="date"
              value={draft.dueDate}
              onChange={(e) => change({ dueDate: e.target.value })}
              className="field"
              data-testid={`input-${mode}-dueDate`}
            />
          </Field>
          <Field label="Project, area, resource or archive" htmlFor={`${uid}-project`} className="sm:col-span-3">
            <select
              id={`${uid}-project`}
              value={adding ?? (isNew ? NEW_PROJECT : draft.project)}
              onChange={(e) => pickName(e.target.value)}
              className="field"
              data-testid={`select-${mode}-project`}
            >
              <option value="">None</option>
              {[
                ['Projects', names.projects],
                ['Areas', names.areas],
                ['Resources', names.resources],
                ['Archives', names.archives],
                ['Other names', names.other],
              ].map(([label, list]) =>
                list.length > 0 ? (
                  <optgroup key={label as string} label={label as string}>
                    {(list as string[]).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </optgroup>
                ) : null,
              )}
              <option value={NEW_PROJECT}>+ New project...</option>
              <option value={NEW_AREA}>+ New area...</option>
              <option value={NEW_RESOURCE}>+ New resource...</option>
              <option value={NEW_ARCHIVE}>+ New archive...</option>
            </select>
            {isNew ? (
              <input
                type="text"
                autoComplete="off"
                autoFocus={adding !== null}
                value={draft.project}
                onChange={(e) => {
                  setAdding((a) => a ?? NEW_PROJECT);
                  change({ project: e.target.value });
                }}
                aria-label="New name"
                placeholder={
                  adding === NEW_AREA ? 'Name of the new area' : adding === NEW_RESOURCE ? 'Name of the new resource' : adding === NEW_ARCHIVE ? 'Name of the new archive' : 'Name of the new project'
                }
                className="field mt-2"
                data-testid={`input-${mode}-project`}
              />
            ) : null}
          </Field>
          {text('delegatedTo', 'Waiting on', { placeholder: 'Who is doing it?', className: 'sm:col-span-3' })}
          {text('url', 'Folder link or location on your computer', {
            placeholder: 'https://... or C:\\Documents\\...',
            className: 'sm:col-span-6',
          })}
          {text('contactName', 'Contact name', { className: 'sm:col-span-2' })}
          {text('contactEmail', 'Contact email', { type: 'email', className: 'sm:col-span-2' })}
          {text('contactPhone', 'Contact phone', { type: 'tel', className: 'sm:col-span-2' })}
          <Field label="Note" htmlFor={`${uid}-notes`} className="sm:col-span-6">
            <textarea
              id={`${uid}-notes`}
              rows={3}
              value={draft.notes}
              onChange={(e) => change({ notes: e.target.value })}
              placeholder="Confirmation number, what was said, what comes next"
              className="field resize-y"
              data-testid={`input-${mode}-notes`}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-x-6 sm:col-span-6">
            {tick('Pin to the top', draft.pinned, (pinned) => change({ pinned }), 'pinned')}
            {draft.status === 'Done'
              ? null
              : tick('On hold', draft.onHold, (onHold) => change({ onHold }), 'onHold')}
            {editing
              ? tick('Done', draft.status === 'Done', (done) => change({ status: done ? 'Done' : 'Doing' }), 'done')
              : null}
          </div>
        </div>
      ) : null}

      {editing ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving} data-testid="button-save-task">
            {saving ? 'Saving' : 'Save changes'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving} data-testid="button-cancel-edit">
            Cancel
          </Button>
        </div>
      ) : null}
    </form>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
