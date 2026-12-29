import { useRef, useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';

import { cn } from '@/lib/utils';

interface DemoTask {
  id: number;
  title: string;
  note: string;
  tone?: 'late' | 'soon';
  done?: boolean;
}

const START: DemoTask[] = [
  { id: 1, title: 'Renew the car insurance', note: 'Due tomorrow', tone: 'soon' },
  { id: 2, title: 'Send the invoice for the kitchen job', note: 'Projects' },
  { id: 3, title: 'Signed lease', note: 'Waiting on Marta' },
];

/** A working slice of the product: type, press Enter, tick off. Nothing is stored. */
export function TryIt() {
  const [tasks, setTasks] = useState(START);
  const [title, setTitle] = useState('');
  const [added, setAdded] = useState(false);
  const nextId = useRef(4);
  const inputRef = useRef<HTMLInputElement>(null);

  function add(e: FormEvent) {
    e.preventDefault();
    const text = title.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    setTasks((list) => [{ id: nextId.current++, title: text, note: 'Inbox' }, ...list].slice(0, 5));
    setTitle('');
    setAdded(true);
  }

  return (
    <div>
      <div className="ml-5 flex gap-1" aria-hidden="true">
        <span className="rounded-t-xl bg-card px-4 pb-1 pt-2.5 text-[0.9375rem] font-semibold">Today</span>
        <span className="mt-1.5 w-16 rounded-t-xl bg-accent" />
        <span className="mt-1.5 w-16 rounded-t-xl bg-primary" />
      </div>
      <div className="rounded-2xl bg-card p-3 shadow-sheet sm:p-4">
        <form onSubmit={add} className="flex items-center gap-2">
          <label htmlFor="try-title" className="sr-only">Try it: write a task</label>
          <input
            id="try-title"
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            autoComplete="off"
            enterKeyHint="done"
            placeholder="Try it: what is on your mind?"
            className="field min-w-0 flex-1 !min-h-12"
            data-testid="input-try-title"
          />
          <button
            type="submit"
            aria-label="Add to the example list"
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-[0.625rem] bg-primary text-primary-foreground"
            data-testid="button-try-add"
          >
            <Plus className="size-5" aria-hidden="true" />
          </button>
        </form>
        <ul className="mt-2 divide-y">
          {tasks.map((t) => (
            <li key={t.id} className={cn(t.id > 3 && 'animate-in fade-in slide-in-from-top-3 duration-300')}>
              <button
                type="button"
                aria-pressed={Boolean(t.done)}
                onClick={() => setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
                className="flex min-h-14 w-full items-center gap-3 px-1.5 py-2 text-left"
                data-testid={`button-try-task-${t.id}`}
              >
                <span
                  className={cn(
                    'inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                    t.done ? 'border-primary bg-primary text-primary-foreground' : 'border-input text-transparent',
                  )}
                >
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className={cn('min-w-0 flex-1 break-words font-semibold', t.done && 'font-medium text-muted-foreground line-through')}>
                  {t.title}
                </span>
                <span className={cn('shrink-0 text-sm text-muted-foreground', t.tone === 'soon' && !t.done && 'rounded-md bg-warn px-2 py-0.5 font-semibold text-warn-foreground')}>
                  {t.note}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="px-1.5 pb-1 pt-3 text-sm text-muted-foreground" role="status">
          {added ? 'That is all it takes. This example is not saved, your own list will be.' : 'A small example. Add something, or tick one off.'}
        </p>
      </div>
    </div>
  );
}
