import { useEffect, useRef, type ReactNode } from 'react';
import { ClerkProvider, Show, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';

import { ErrorBoundary } from '@/components/error-boundary';
import { SplashScreen } from '@/components/message-screen';
import { SignedIn } from '@/components/signed-in';
import { Toaster } from '@/components/ui/sonner';
import { clerkAppearance } from '@/lib/clerk-appearance';
import { basePath } from '@/lib/paths';
import { queryClient } from '@/lib/query-client';
import AdminPage from '@/pages/admin';
import { SignInPage, SignUpPage } from '@/pages/auth';
import BackupPage from '@/pages/backup';
import HelpPage from '@/pages/help';
import LandingPage from '@/pages/landing';
import NotFound from '@/pages/not-found';
import ProjectsPage from '@/pages/projects';
import TasksPage from '@/pages/tasks';

// Resolves the key from window.location.hostname so the same build serves
// multiple Clerk custom domains.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in dev (intentional), set automatically in production.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

// Clerk passes full paths to routerPush/routerReplace, but wouter's
// setLocation prepends the base, so strip it to avoid doubling.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

function HomeRedirect() {
  const { isLoaded } = useAuth();
  if (!isLoaded) return <SplashScreen />;
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/tasks" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

const TasksRoute = () => <SignedIn>{(me) => <TasksPage key={me.id} me={me} />}</SignedIn>;
const ProjectsRoute = () => <SignedIn>{() => <ProjectsPage />}</SignedIn>;
const BackupRoute = () => <SignedIn>{() => <BackupPage />}</SignedIn>;
const HelpRoute = () => <SignedIn>{() => <HelpPage />}</SignedIn>;
const AdminRoute = () => <SignedIn>{(me) => <AdminPage me={me} />}</SignedIn>;

// Clears cached data when the signed-in user changes.
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: 'Welcome back',
            subtitle: 'Sign in to open your list',
          },
        },
        signUp: {
          start: {
            title: 'Create your account',
            subtitle: 'Then write down the first thing on your mind',
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <RoutedErrorBoundary>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route path="/tasks" component={TasksRoute} />
            <Route path="/projects" component={ProjectsRoute} />
            <Route path="/backup" component={BackupRoute} />
            <Route path="/help" component={HelpRoute} />
            <Route path="/admin" component={AdminRoute} />
            <Route component={NotFound} />
          </Switch>
        </RoutedErrorBoundary>
        <Toaster />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
