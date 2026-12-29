export function errorStatus(err: unknown): number | null {
  const status = (err as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : null;
}

/** A plain-language reason, for showing under an error heading. */
export function errorReason(err: unknown): string {
  const status = errorStatus(err);
  if (status === null) return 'Check your internet connection and try again.';
  if (status === 401) return 'You have been signed out. Please sign in again.';
  const message = (err as { data?: { error?: unknown } | null }).data?.error;
  if (typeof message === 'string' && message.trim()) return message;
  return 'Something went wrong on our side. Please try again in a moment.';
}
