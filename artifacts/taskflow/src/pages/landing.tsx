import { Link } from 'wouter';

import { Brand } from '@/components/brand';
import { TryIt } from '@/components/try-it';
import { usePageTitle } from '@/hooks/use-page-title';
import { BUCKETS } from '@/lib/tasks';
import { cn } from '@/lib/utils';

const image = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const primaryLink =
  'inline-flex min-h-12 items-center justify-center rounded-lg px-6 text-[1.0625rem] font-semibold transition-transform active:translate-y-px';

export default function LandingPage() {
  usePageTitle('TaskFlow: a calm place for everything you have to do');
  return (
    <div className="min-h-[100dvh] overflow-x-clip">
      <header className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between px-5 sm:px-8">
        <Brand />
        <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-felt" data-testid="link-sign-in">
          Sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-14">
          <div>
            <h1 className="text-balance font-serif text-[2.75rem] leading-[1.06] tracking-[-0.015em] sm:text-6xl">
              A clear desk for everything you have to do
            </h1>
            <p className="mt-6 max-w-md text-xl leading-relaxed text-muted-foreground">
              Errands, clients, projects, people to call back. Write it down in seconds, then see what matters today.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/sign-up" className={cn(primaryLink, 'bg-primary text-primary-foreground')} data-testid="link-create-account">
                Create an account
              </Link>
              <Link href="/sign-in" className={cn(primaryLink, 'border border-input/60')} data-testid="link-sign-in-hero">
                Sign in
              </Link>
            </div>
          </div>
          <TryIt />
        </section>

        <div className="h-64 overflow-hidden bg-felt sm:h-[26rem]">
          <img
            src={image('desk-top.jpg')}
            alt="A tidy desk seen from above, with blank cards, a pen and a key"
            className="size-full object-cover object-[50%_72%]"
          />
        </div>

        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <h2 className="max-w-2xl text-balance font-serif text-3xl leading-tight sm:text-[2.75rem]">
              Open it in the morning and know where you stand
            </h2>
            <div className="mt-10 grid gap-x-16 gap-y-9 md:grid-cols-2 md:gap-y-12">
              <Point title="Late and due soon, up front">
                One line at the top tells you what is overdue and what is coming in the next two days.
              </Point>
              <Point title="People you are waiting on">
                Handed something over? It gets its own section, with their phone and email one tap away.
              </Point>
              <Point title="The folder next to the task">
                Add a link to a shared folder, or the place on your computer where the papers are.
              </Point>
              <Point title="Hard to lose anything">
                Deleted the wrong task? Undo it. Finished ones are kept, and you can save a copy of your list whenever you like.
              </Point>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[5fr_6fr] lg:items-center lg:gap-16">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-felt lg:aspect-[4/5]">
            <img
              src={image('card-tray.jpg')}
              alt="A box of blank index cards sorted behind five dividers"
              loading="lazy"
              className="size-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-balance font-serif text-3xl leading-tight sm:text-[2.75rem]">Five places. That is the whole system.</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Everything starts in the Inbox. Move it when you feel like it. The method is called PARA, but you never need to remember that.
            </p>
            <dl className="mt-7 divide-y divide-input/30 border-y border-input/30">
              {BUCKETS.map((b) => (
                <div key={b.value} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3.5">
                  <dt className="flex items-center gap-2.5 self-start font-semibold">
                    <span className={cn('size-3 shrink-0 rounded-[3px]', b.dot)} aria-hidden="true" />
                    {b.label}
                  </dt>
                  <dd className="text-muted-foreground">{b.hint}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-accent text-accent-foreground">
          <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-serif text-3xl leading-tight sm:text-4xl">What is the first thing on your list?</h2>
              <p className="mt-3 text-lg">Your tasks are private to you. Not even an admin can read them.</p>
            </div>
            <Link href="/sign-up" className={cn(primaryLink, 'shrink-0 self-start bg-primary text-primary-foreground md:self-auto')} data-testid="link-create-account-end">
              Create an account
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function Point({ title, children }: { title: string; children: string }) {
  return (
    <div className="max-w-md">
      <h3 className="text-xl font-semibold text-accent">{title}</h3>
      <p className="mt-2 text-lg leading-relaxed text-primary-foreground/85">{children}</p>
    </div>
  );
}
