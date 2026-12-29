import { Link } from 'wouter';

import { MessageScreen } from '@/components/message-screen';
import { usePageTitle } from '@/hooks/use-page-title';

export default function NotFound() {
  usePageTitle('Page not found | TaskFlow');
  return (
    <MessageScreen
      title="There is nothing at this address"
      testId="screen-not-found"
      actions={
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
          data-testid="link-not-found-home"
        >
          Go to TaskFlow
        </Link>
      }
    >
      The link may be old or mistyped. Your tasks are safe.
    </MessageScreen>
  );
}
