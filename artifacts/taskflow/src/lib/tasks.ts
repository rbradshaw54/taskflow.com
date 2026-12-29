import type {
  ProjectName,
  Task,
  TaskInput,
  TaskParaCategory,
  TaskPriority,
} from '@workspace/api-client-react';

export const BUCKETS: {
  value: TaskParaCategory;
  label: string;
  hint: string;
  dot: string;
}[] = [
  {
    value: '00_Inbox',
    label: 'Inbox',
    hint: 'New things you have not sorted yet.',
    dot: 'bg-bucket-inbox',
  },
  {
    value: '10_Projects',
    label: 'Projects',
    hint: 'Work with a finish line, like moving house or launching a website.',
    dot: 'bg-bucket-projects',
  },
  {
    value: '20_Areas',
    label: 'Areas',
    hint: 'Parts of life you look after all the time, like health, money or clients.',
    dot: 'bg-bucket-areas',
  },
  {
    value: '30_Resources',
    label: 'Resources',
    hint: 'Useful things to keep at hand, like links, ideas and reference notes.',
    dot: 'bg-bucket-resources',
  },
  {
    value: '40_Archives',
    label: 'Archives',
    hint: 'Finished or put away. Out of sight, but never gone.',
    dot: 'bg-bucket-archives',
  },
];

export interface Names {
  projects: string[];
  areas: string[];
  resources: string[];
  archives: string[];
  other: string[];
}

/** Every project, area, resource or archive name, grouped by the tasks that carry it. */
export function namesInUse(tasks: Task[], saved: ProjectName[] = []): Names {
  const found = new Map<string, Set<string>>();
  for (const s of saved) found.set(s.name, new Set());
  const chosen = new Map(saved.map((s) => [s.name, s.kind]));
  for (const t of tasks) {
    const name = t.project.trim();
    if (name) found.set(name, (found.get(name) ?? new Set()).add(t.para_category));
  }
  const names: Names = { projects: [], areas: [], resources: [], archives: [], other: [] };
  for (const [name, buckets] of [...found].sort(([a], [b]) => a.localeCompare(b))) {
    const kind =
      chosen.get(name) ??
      (buckets.has('10_Projects')
        ? 'project'
        : buckets.has('20_Areas')
          ? 'area'
          : buckets.has('30_Resources')
            ? 'resource'
            : buckets.has('40_Archives')
              ? 'archive'
              : null);
    if (kind === 'project') names.projects.push(name);
    else if (kind === 'area') names.areas.push(name);
    else if (kind === 'resource') names.resources.push(name);
    else if (kind === 'archive') names.archives.push(name);
    else names.other.push(name);
  }
  return names;
}

export const bucketOf = (value: string) =>
  BUCKETS.find((b) => b.value === value) ?? BUCKETS[0];

export const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];
const PRIORITY_RANK: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

export type View = 'active' | 'pinned' | 'onHold' | 'done';
export type Glance = 'overdue' | 'soon' | 'waiting';

export const VIEWS: { value: View; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pinned', label: 'Pinned' },
  { value: 'onHold', label: 'On hold' },
  { value: 'done', label: 'Done' },
];

export function blankTask(): TaskInput {
  return {
    title: '',
    status: 'Doing',
    para_category: '00_Inbox',
    project: '',
    priority: 'Medium',
    dueDate: '',
    url: '',
    delegatedTo: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    notes: '',
    pinned: false,
    onHold: false,
  };
}

/** Every editable field, without id or createdAt. */
export function toInput(t: Task | TaskInput): TaskInput {
  return {
    title: t.title,
    status: t.status,
    para_category: t.para_category,
    project: t.project,
    priority: t.priority,
    dueDate: t.dueDate,
    url: t.url,
    delegatedTo: t.delegatedTo,
    contactName: t.contactName,
    contactEmail: t.contactEmail,
    contactPhone: t.contactPhone,
    notes: t.notes,
    pinned: t.pinned,
    onHold: t.onHold,
  };
}

export function cleanInput(t: TaskInput): TaskInput {
  return {
    ...t,
    title: t.title.trim(),
    project: t.project.trim(),
    url: t.url.trim(),
    delegatedTo: t.delegatedTo.trim(),
    contactName: t.contactName.trim(),
    contactEmail: t.contactEmail.trim(),
    contactPhone: t.contactPhone.trim(),
    notes: t.notes.trim(),
    onHold: t.status === 'Done' ? false : t.onHold,
  };
}

export const sameInput = (a: TaskInput, b: TaskInput) =>
  JSON.stringify(toInput(a)) === JSON.stringify(toInput(b));

export const isWaiting = (t: Task) => t.delegatedTo.trim() !== '';

export function inView(t: Task, view: View): boolean {
  if (view === 'done') return t.status === 'Done';
  if (t.status === 'Done') return false;
  if (view === 'pinned') return t.pinned;
  if (view === 'onHold') return t.onHold;
  return true;
}

export function matchesSearch(t: Task, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    t.title,
    t.project,
    t.delegatedTo,
    t.contactName,
    t.contactEmail,
    t.contactPhone,
    t.notes,
    t.url,
  ]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

export function compareTasks(a: Task, b: Task): number {
  return (
    Number(b.pinned) - Number(a.pinned) ||
    (PRIORITY_RANK[b.priority] ?? 0) - (PRIORITY_RANK[a.priority] ?? 0) ||
    Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

/** Whole days from today to a YYYY-MM-DD date, both read as local time. */
export function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const due = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

export function glanceOf(t: Task): { overdue: boolean; soon: boolean; waiting: boolean } {
  if (t.status === 'Done') return { overdue: false, soon: false, waiting: false };
  const days = daysUntil(t.dueDate);
  return {
    overdue: days !== null && days < 0,
    soon: days !== null && days >= 0 && days <= 2,
    waiting: isWaiting(t),
  };
}

export function niceDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function dueMeta(t: Task): { tone: 'late' | 'soon' | 'quiet'; label: string } | null {
  if (!t.dueDate) return null;
  const date = niceDate(t.dueDate);
  const days = daysUntil(t.dueDate);
  if (t.status !== 'Done' && days !== null) {
    if (days < 0) return { tone: 'late', label: `Overdue, ${date}` };
    if (days === 0) return { tone: 'soon', label: `Due today, ${date}` };
    if (days === 1) return { tone: 'soon', label: `Due tomorrow, ${date}` };
    if (days === 2) return { tone: 'soon', label: `Due in 2 days, ${date}` };
  }
  return { tone: 'quiet', label: `Due ${date}` };
}

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

export function localDateStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Reads one entry of a backup file, filling in anything an older file lacks. */
export function readBackupItem(item: unknown): Record<string, unknown> | null {
  if (!item || typeof item !== 'object') return null;
  const t = item as Record<string, unknown>;
  if (typeof t.title !== 'string' || !t.title.trim()) return null;
  const text = (v: unknown) =>
    typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  const id = text(t.id);
  return {
    ...(id ? { id } : {}),
    title: t.title.trim(),
    status: t.status === 'Done' ? 'Done' : 'Doing',
    para_category: BUCKETS.some((b) => b.value === t.para_category)
      ? t.para_category
      : '00_Inbox',
    project: text(t.project),
    priority: PRIORITIES.includes(t.priority as TaskPriority) ? t.priority : 'Medium',
    dueDate: text(t.dueDate),
    url: text(t.url),
    delegatedTo: text(t.delegatedTo),
    contactName: text(t.contactName),
    contactEmail: text(t.contactEmail),
    contactPhone: text(t.contactPhone),
    notes: text(t.notes),
    pinned: Boolean(t.pinned),
    onHold: Boolean(t.onHold),
  };
}
