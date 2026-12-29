import type { ReactNode } from 'react';
import { Show, useAuth, useClerk } from '@clerk/react';
import { useGetMe, type Me } from '@workspace/api-client-react';
import { Redirect } from 'wouter';

import { AppShell } from '@/components/app-shell';
import { MessageScreen, SplashScreen } from '@/components/message-screen';
import { Button } from '@/components/ui/button';
import { errorReason, errorStatus } from '@/lib/errors';
import { homeUrl } from '@/lib/paths';

/** Wraps every private page: needs a signed-in person whose access is on. */
export function SignedIn({ children }: { children: (me: Me) => ReactNode }) {
  const { isLoaded } = useAuth();
  if (!isLoaded) return <SplashScreen />;
  return (
    <>
      <Show when="signed-in">
        <AccountGate>{children}</AccountGate>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function AccountGate({ children }: { children: (me: Me) => ReactNode }) {
  const { data: me, error, refetch, isFetching } = useGetMe();
  const { signOut } = useClerk();
  const signOutButton = (
    <Button
      variant="outline"
      onClick={() => void signOut({ redirectUrl: homeUrl })}
      data-testid="button-sign-out-screen"
    >
      Sign out
    </Button>
  );

  if (errorStatus(error) === 403) {
    return (
      <MessageScreen title="Your access is switched off" actions={signOutButton} testId="screen-disabled">
        An admin has turned off access for this account, so your tasks cannot be opened right now.
        If you think this is a mistake, please contact the person who runs TaskFlow for you.
      </MessageScreen>
    );
  }
  if (me) return <AppShell me={me}>{children(me)}</AppShell>;
  if (error) {
    return (
      <MessageScreen
        title="We could not open your account"
        testId="screen-account-error"
        actions={
          <>
            <Button onClick={() => void refetch()} disabled={isFetching} data-testid="button-retry-account">
              {isFetching ? 'Trying again' : 'Try again'}
            </Button>
            {signOutButton}
          </>
        }
      >
        {errorReason(error)}
      </MessageScreen>
    );
  }
  return <SplashScreen />;
}
