import { useEffect } from 'react';

import { recordError } from '@/core/analytics';
import { ErrorScreen } from '@/core/ui';
import { errorCopy } from '@/product/config/errorCopy';

/**
 * Expo Router shows this in place of a screen (or the whole app) when rendering throws. It reports
 * the error to Crashlytics (if the user allows crash data) and offers a retry.
 */
export function RootErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => {
    recordError(error, 'ErrorBoundary');
  }, [error]);

  return (
    <ErrorScreen
      title={errorCopy.title}
      body={errorCopy.body}
      retryLabel={errorCopy.retry}
      onRetry={() => void retry()}
    />
  );
}
