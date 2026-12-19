import type { FallbackProps } from 'react-error-boundary';

const ErrorFallback = ({ error, resetErrorBoundary }: FallbackProps) => (
  <div role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
    <p>Something went wrong:</p>
    <pre className="whitespace-pre-wrap">{error instanceof Error ? error.message : String(error)}</pre>
    <button type="button" onClick={resetErrorBoundary} className="mt-2 underline">Try again</button>
  </div>
);

export default ErrorFallback;
