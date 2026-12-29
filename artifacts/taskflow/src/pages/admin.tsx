import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetAdminOverviewQueryKey,
  getListAdminUsersQueryKey,
  useGetAdminOverview,
  useListAdminUsers,
  useUpdateAdminUser,
  type AdminUser,
  type AdminUserUpdate,
  type Me,
} from '@workspace/api-client-react';
import { toast } from 'sonner';
import { Link } from 'wouter';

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
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/use-page-title';
import { errorReason } from '@/lib/errors';
import { plural } from '@/lib/tasks';
import { cn } from '@/lib/utils';

const day = (value: string | null | undefined) => {
  const d = new Date(value ?? '');
  return Number.isNaN(d.getTime())
    ? 'not yet'
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function AdminPage({ me }: { me: Me }) {
  usePageTitle('Admin | TaskFlow');
  if (me.role !== 'admin') {
    return (
      <>
        <PageHeading title="This page is for admins">Your own tasks are right where you left them.</PageHeading>
        <Link
          href="/tasks"
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
          data-testid="link-back-to-tasks"
        >
          Go to my tasks
        </Link>
      </>
    );
  }
  return <AdminContent me={me} />;
}

function AdminContent({ me }: { me: Me }) {
  const qc = useQueryClient();
  const overview = useGetAdminOverview();
  const people = useListAdminUsers();
  const updateUser = useUpdateAdminUser();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [asking, setAsking] = useState<AdminUser | null>(null);

  async function change(user: AdminUser, data: AdminUserUpdate, success: string) {
    setBusyId(user.id);
    try {
      await updateUser.mutateAsync({ id: user.id, data });
      toast.success(success);
      await Promise.all([
        qc.invalidateQueries({ queryKey: getListAdminUsersQueryKey() }),
        qc.invalidateQueries({ queryKey: getGetAdminOverviewQueryKey() }),
      ]);
    } catch (err) {
      toast.error('That change was not saved', { description: errorReason(err) });
    } finally {
      setBusyId(null);
    }
  }

  const nameOf = (u: AdminUser) => u.name.trim() || u.email;
  const o = overview.data;

  return (
    <>
      <PageHeading title="People and access">
        Decide who can use TaskFlow. Tasks are private: you can see how many someone has, never what they say.
      </PageHeading>

      <section aria-label="Overview" className="mb-8 px-1">
        {o ? (
          <dl className="flex flex-wrap items-end gap-x-10 gap-y-5">
            <Figure label="people" value={o.totalUsers} big />
            <Figure label="active in the last 7 days" value={o.activeUsersLast7Days} />
            <Figure label="with access off" value={o.disabledUsers} />
            <Figure label="open tasks" value={o.openTasks} />
            <Figure label="tasks in total" value={o.totalTasks} />
          </dl>
        ) : overview.error ? (
          <LoadProblem what="the overview" error={overview.error} retry={() => void overview.refetch()} />
        ) : (
          <Skeleton className="h-16 w-full max-w-xl bg-felt" />
        )}
      </section>

      <section aria-labelledby="people-heading" className="overflow-hidden rounded-2xl bg-card shadow-sheet">
        <h2 id="people-heading" className="border-b px-5 py-4 font-serif text-xl sm:px-6">
          Everyone with an account
        </h2>
        {people.data ? (
          people.data.length === 0 ? (
            <p className="px-6 py-10 text-muted-foreground">No one has signed up yet.</p>
          ) : (
            <ul className="divide-y">
              {people.data.map((u) => {
                const isMe = u.id === me.id;
                const busy = busyId === u.id;
                return (
                  <li
                    key={u.id}
                    className={cn('flex flex-col gap-4 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between', u.disabled && 'bg-muted')}
                    data-testid={`row-user-${u.id}`}
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="break-words text-[1.0625rem] font-semibold">{nameOf(u)}</span>
                        {isMe ? <Tag>You</Tag> : null}
                        {u.role === 'admin' ? <Tag className="bg-primary text-primary-foreground">Admin</Tag> : null}
                        {u.disabled ? <Tag className="bg-late text-late-foreground">Access off</Tag> : null}
                      </p>
                      {u.name.trim() ? <p className="break-all text-muted-foreground">{u.email}</p> : null}
                      <p className="mt-1 text-sm text-muted-foreground">
                        {plural(u.taskCount, 'task')}. Joined {day(u.createdAt)}. Last here {day(u.lastSeenAt)}.
                      </p>
                    </div>
                    {isMe ? (
                      <p className="shrink-0 text-sm text-muted-foreground">You cannot change your own account.</p>
                    ) : (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void change(
                              u,
                              { role: u.role === 'admin' ? 'user' : 'admin' },
                              u.role === 'admin' ? `${nameOf(u)} is no longer an admin` : `${nameOf(u)} is now an admin`,
                            )
                          }
                          data-testid={`button-role-${u.id}`}
                        >
                          {u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          className={u.disabled ? '' : 'text-late-foreground'}
                          onClick={() =>
                            u.disabled
                              ? void change(u, { disabled: false }, `${nameOf(u)} can sign in again`)
                              : setAsking(u)
                          }
                          data-testid={`button-access-${u.id}`}
                        >
                          {u.disabled ? 'Turn access on' : 'Turn access off'}
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        ) : people.error ? (
          <div className="p-6">
            <LoadProblem what="the list of people" error={people.error} retry={() => void people.refetch()} />
          </div>
        ) : (
          <div role="status" className="space-y-6 p-6">
            <span className="sr-only">Loading people</span>
            {[0, 1, 2].map((n) => (
              <div key={n} className="space-y-2">
                <Skeleton className="h-5 w-48 bg-secondary" />
                <Skeleton className="h-4 w-64 max-w-full bg-secondary" />
              </div>
            ))}
          </div>
        )}
      </section>

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn off access for {asking ? nameOf(asking) : 'this person'}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will not be able to open TaskFlow. Their tasks are kept, and you can turn access back on at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-disable-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground border-destructive-border"
              onClick={() => asking && void change(asking, { disabled: true }, `Access is off for ${nameOf(asking)}`)}
              data-testid="button-disable-confirm"
            >
              Turn access off
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Figure({ label, value, big }: { label: string; value: number; big?: boolean }) {
  return (
    <div className="flex flex-col-reverse" data-testid={`text-overview-${label.replace(/\s/g, '-')}`}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('font-serif tabular-nums leading-none', big ? 'text-6xl' : 'pb-1 text-3xl')}>
        {value.toLocaleString()}
      </dd>
    </div>
  );
}

function Tag({ children, className }: { children: string; className?: string }) {
  return <span className={cn('rounded-md bg-secondary px-2 py-0.5 text-sm font-semibold', className)}>{children}</span>;
}

function LoadProblem({ what, error, retry }: { what: string; error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4">
      <p>
        We could not load {what}. {errorReason(error)}
      </p>
      <Button variant="outline" size="sm" onClick={retry} data-testid={`button-retry-${what.replace(/\s/g, '-')}`}>
        Try again
      </Button>
    </div>
  );
}
