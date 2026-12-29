import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { getGetMeQueryKey } from '@workspace/api-client-react';
import { toast } from 'sonner';

import { errorReason, errorStatus } from '@/lib/errors';

const meKey = getGetMeQueryKey()[0];

// A 403 can mean access was switched off mid-session, so re-check the account.
function recheckAccount(err: unknown) {
  if (errorStatus(err) === 403) {
    void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  }
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (err, query) => {
      // The account check has its own full-page message.
      if (query.queryKey[0] === meKey) return;
      toast.error('Could not load the latest information', {
        id: `load-${String(query.queryKey[0])}`,
        description: errorReason(err),
      });
      recheckAccount(err);
    },
  }),
  mutationCache: new MutationCache({ onError: recheckAccount }),
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (count, err) => {
        const status = errorStatus(err);
        if (status !== null && status >= 400 && status < 500) return false;
        return count < 2;
      },
    },
  },
});
