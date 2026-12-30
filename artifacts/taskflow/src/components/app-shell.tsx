import type { ReactNode } from 'react';
import { useClerk } from '@clerk/react';
import type { Me } from '@workspace/api-client-react';
import { ChevronDown, CircleHelp, FolderKanban, HardDriveDownload, ListTodo, LogOut, Menu, Users } from 'lucide-react';
import { Link, useLocation } from 'wouter';

import { Brand } from '@/components/brand';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { homeUrl } from '@/lib/paths';
import { cn } from '@/lib/utils';

export function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const { signOut } = useClerk();
  const [location, setLocation] = useLocation();

  const links = [
    { href: '/tasks', label: 'Tasks', icon: ListTodo },
    { href: '/projects', label: 'Projects', icon: FolderKanban },
    { href: '/backup', label: 'Backup and data', icon: HardDriveDownload },
    { href: '/help', label: 'Help', icon: CircleHelp },
    ...(me.role === 'admin' ? [{ href: '/admin', label: 'Admin', icon: Users }] : []),
  ];
  const who = me.name.trim() || me.email;

  return (
    <div className="min-h-[100dvh]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/tasks" aria-label="TaskFlow, go to tasks" className="rounded-lg" data-testid="link-home">
            <Brand />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={location === href ? 'page' : undefined}
                data-testid={`link-nav-${href.slice(1)}`}
                className={cn(
                  'rounded-lg px-3 py-2 text-[0.9375rem] font-medium transition-colors hover:bg-felt',
                  location === href ? 'text-foreground underline decoration-accent decoration-[3px] underline-offset-8' : 'text-muted-foreground',
                )}
              >
                {label}
              </Link>
            ))}
          </nav>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Menu and account"
              data-testid="button-account-menu"
              className="flex min-h-11 max-w-[11rem] items-center gap-2 rounded-lg px-2 text-[0.9375rem] font-medium transition-colors hover:bg-felt"
            >
              <span className="hidden truncate md:inline">{who}</span>
              <ChevronDown className="hidden size-4 shrink-0 md:block" aria-hidden="true" />
              <Menu className="size-6 md:hidden" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-xl p-2">
              <div className="px-2 pb-2 pt-1">
                {me.name.trim() ? (
                  <p className="truncate font-semibold" data-testid="text-user-name">{me.name}</p>
                ) : null}
                <p className="truncate text-sm text-muted-foreground" data-testid="text-user-email">{me.email}</p>
              </div>
              <DropdownMenuSeparator />
              <div className="md:hidden">
                {links.map(({ href, label, icon: Icon }) => (
                  <DropdownMenuItem
                    key={href}
                    onSelect={() => setLocation(href)}
                    className={cn('min-h-11 gap-3 text-base', location === href && 'font-semibold')}
                    data-testid={`menu-nav-${href.slice(1)}`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </div>
              <DropdownMenuItem
                onSelect={() => void signOut({ redirectUrl: homeUrl })}
                className="min-h-11 gap-3 text-base md:min-h-10 md:text-[0.9375rem]"
                data-testid="button-sign-out"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-4xl px-3 pb-28 pt-4 sm:px-6 sm:pt-6">
        {children}
      </main>
    </div>
  );
}

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl px-1">
      <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{title}</h1>
      {children ? <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{children}</p> : null}
    </div>
  );
}
