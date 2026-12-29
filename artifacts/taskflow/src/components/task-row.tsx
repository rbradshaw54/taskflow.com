import { useState } from 'react';
import type { Task } from '@workspace/api-client-react';
import {
  Archive,
  CalendarDays,
  Check,
  Copy,
  Ellipsis,
  Flag,
  FolderOpen,
  Hourglass,
  Mail,
  Pause,
  Pencil,
  Phone,
  Pin,
  PinOff,
  Play,
  StickyNote,
  Trash2,
  UserRound,
} from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { TaskActions } from '@/hooks/use-task-actions';
import { copyPath } from '@/lib/copy-text';
import { bucketOf, dueMeta } from '@/lib/tasks';
import { cn } from '@/lib/utils';

const iconButton =
  'inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground';
const quietLink =
  'inline-flex min-h-8 min-w-0 items-center gap-1.5 font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary';

export function TaskRow({ task: t, actions, onEdit }: { task: Task; actions: TaskActions; onEdit: (t: Task) => void }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const done = t.status === 'Done';
  const due = dueMeta(t);
  const bucket = bucketOf(t.para_category);
  const location = t.url.trim();
  const isWeb = /^https?:\/\//i.test(location);
  const person = t.delegatedTo.trim();

  return (
    <article
      data-testid={`card-task-${t.id}`}
      className={cn(
        'relative flex gap-2 py-3 pl-2 pr-1 sm:gap-3 sm:py-4 sm:pl-4 sm:pr-3',
        t.pinned && 'bg-accent/20',
        t.onHold && !done && 'bg-muted',
      )}
    >
      <button
        type="button"
        onClick={() => void actions.toggleDone(t)}
        aria-label={done ? `Move back to doing: ${t.title}` : `Mark as done: ${t.title}`}
        title={done ? 'Move back to doing' : 'Mark as done'}
        data-testid={`button-toggle-done-${t.id}`}
        className="group -my-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <span
          className={cn(
            'inline-flex size-6 items-center justify-center rounded-full border-2 transition-colors',
            done
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-input text-transparent group-hover:border-primary group-hover:text-primary',
          )}
        >
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
      </button>

      <div className="min-w-0 flex-1 pt-1">
        <h3
          className={cn(
            'break-words text-[1.0625rem] font-semibold leading-snug',
            done && 'font-medium text-muted-foreground line-through decoration-1',
          )}
          data-testid={`text-title-${t.id}`}
        >
          {t.title}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm text-muted-foreground">
          {due ? (
            <span
              data-testid={`status-due-${t.id}`}
              className={cn(
                'inline-flex items-center gap-1.5',
                due.tone !== 'quiet' && 'rounded-md px-2 py-0.5 font-semibold',
                due.tone === 'late' && 'bg-late text-late-foreground',
                due.tone === 'soon' && 'bg-warn text-warn-foreground',
              )}
            >
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {due.label}
            </span>
          ) : null}
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className={cn('size-2.5 shrink-0 rounded-[3px]', bucket.dot)} aria-hidden="true" />
            <span className="break-words">
              {bucket.label}
              {t.project ? `: ${t.project}` : ''}
            </span>
          </span>
          <span className={cn('inline-flex items-center gap-1', t.priority === 'High' && 'font-semibold text-foreground')}>
            {t.priority === 'High' ? <Flag className="size-3.5 fill-current" aria-hidden="true" /> : null}
            {t.priority}
            <span className="sr-only"> priority</span>
          </span>
          {person ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Hourglass className="size-3.5" aria-hidden="true" />
              Waiting on {person}
            </span>
          ) : null}
          {t.onHold && !done ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Pause className="size-3.5" aria-hidden="true" />
              On hold
            </span>
          ) : null}
          {t.notes ? (
            <button
              type="button"
              onClick={() => setNoteOpen((o) => !o)}
              aria-expanded={noteOpen}
              data-testid={`button-note-${t.id}`}
              className="-my-1 inline-flex min-h-8 items-center gap-1.5 rounded-md font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
            >
              <StickyNote className="size-3.5" aria-hidden="true" />
              {noteOpen ? 'Hide note' : 'Show note'}
            </button>
          ) : null}
        </div>

        {t.contactName || t.contactEmail || t.contactPhone ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 text-sm">
            {t.contactName ? (
              <span className="inline-flex min-h-8 items-center gap-1.5">
                <UserRound className="size-3.5" aria-hidden="true" />
                {t.contactName}
              </span>
            ) : null}
            {t.contactEmail ? (
              <a href={`mailto:${t.contactEmail}`} className={quietLink} data-testid={`link-email-${t.id}`}>
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="break-all">{t.contactEmail}</span>
              </a>
            ) : null}
            {t.contactPhone ? (
              <a href={`tel:${t.contactPhone.replace(/[^+\d]/g, '')}`} className={quietLink} data-testid={`link-phone-${t.id}`}>
                <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                {t.contactPhone}
              </a>
            ) : null}
          </div>
        ) : null}

        {isWeb ? (
          <a
            href={location}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(quietLink, 'mt-1 text-sm')}
            data-testid={`link-folder-${t.id}`}
          >
            <FolderOpen className="size-4" aria-hidden="true" />
            Open folder
          </a>
        ) : location ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <code className="min-w-0 break-all rounded-md bg-secondary px-2 py-1 font-mono text-[0.8125rem]" data-testid={`text-path-${t.id}`}>
              {location}
            </code>
            <button
              type="button"
              onClick={() => void copyPath(location)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 font-medium text-primary hover:bg-secondary"
              data-testid={`button-copy-path-${t.id}`}
            >
              <Copy className="size-3.5" aria-hidden="true" />
              Copy path
            </button>
          </div>
        ) : null}

        {t.notes && noteOpen ? (
          <p
            className="mt-2.5 max-w-prose whitespace-pre-wrap break-words rounded-lg bg-secondary px-3.5 py-3 text-[0.9375rem] leading-relaxed"
            data-testid={`text-note-${t.id}`}
          >
            {t.notes}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col-reverse items-center self-start sm:flex-row">
        <button
          type="button"
          onClick={() => void actions.togglePin(t)}
          aria-label={t.pinned ? `Unpin: ${t.title}` : `Pin to the top: ${t.title}`}
          aria-pressed={t.pinned}
          title={t.pinned ? 'Unpin' : 'Pin to the top'}
          className={cn(iconButton, t.pinned ? 'text-primary' : 'hidden sm:inline-flex')}
          data-testid={`button-pin-${t.id}`}
        >
          <Pin className={cn('size-[1.125rem]', t.pinned && 'fill-current')} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onEdit(t)}
          aria-label={`Edit: ${t.title}`}
          title="Edit"
          className={cn(iconButton, 'hidden sm:inline-flex')}
          data-testid={`button-edit-${t.id}`}
        >
          <Pencil className="size-[1.125rem]" aria-hidden="true" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={iconButton}
            aria-label={`More actions: ${t.title}`}
            title="More actions"
            data-testid={`button-more-${t.id}`}
          >
            <Ellipsis className="size-5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-52 rounded-xl p-1.5 [&_[role=menuitem]]:min-h-11 [&_[role=menuitem]]:gap-3 [&_[role=menuitem]]:text-base sm:[&_[role=menuitem]]:min-h-9 sm:[&_[role=menuitem]]:text-[0.9375rem]"
          >
            <DropdownMenuItem className="sm:hidden" onSelect={() => window.setTimeout(() => onEdit(t), 0)} data-testid={`menu-edit-${t.id}`}>
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem className="sm:hidden" onSelect={() => void actions.togglePin(t)} data-testid={`menu-pin-${t.id}`}>
              {t.pinned ? <PinOff className="size-4" aria-hidden="true" /> : <Pin className="size-4" aria-hidden="true" />}
              {t.pinned ? 'Unpin' : 'Pin to the top'}
            </DropdownMenuItem>
            {done ? null : (
              <DropdownMenuItem onSelect={() => void actions.toggleHold(t)} data-testid={`menu-hold-${t.id}`}>
                {t.onHold ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                {t.onHold ? 'Resume' : 'Put on hold'}
              </DropdownMenuItem>
            )}
            {t.para_category === '40_Archives' ? null : (
              <DropdownMenuItem onSelect={() => void actions.archive(t)} data-testid={`menu-archive-${t.id}`}>
                <Archive className="size-4" aria-hidden="true" />
                Archive
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => void actions.remove(t)}
              className="text-late-foreground focus:bg-late focus:text-late-foreground"
              data-testid={`menu-delete-${t.id}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}
