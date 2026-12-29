import type { ReactNode } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

import { usePageTitle } from '@/hooks/use-page-title';
import { basePath } from '@/lib/paths';

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] bg-background lg:grid-cols-[1fr_1.1fr]">
      <div className="hidden bg-felt lg:block">
        <img src={`${import.meta.env.BASE_URL}images/card-tray.jpg`} alt="" className="sticky top-0 h-[100dvh] w-full object-cover" />
      </div>
      <main className="flex flex-col px-4 pb-12 pt-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-2 font-medium" data-testid="link-back-home">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back
        </Link>
        <div className="flex flex-1 items-center justify-center pt-4">{children}</div>
      </main>
    </div>
  );
}

export function SignInPage() {
  usePageTitle('Sign in | TaskFlow');
  return (
    <AuthFrame>
      {/* path must be the full browser path: Clerk reads window.location.pathname directly */}
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthFrame>
  );
}

export function SignUpPage() {
  usePageTitle('Create an account | TaskFlow');
  return (
    <AuthFrame>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthFrame>
  );
}
