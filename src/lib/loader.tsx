import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';
import App from '../App';
import ErrorFallback from '../components/ErrorFallback';

/** Mount a form into every `[data-form-id]` element on the page. */
export function mountForms(root: ParentNode = document): number {
  const nodes = root.querySelectorAll<HTMLElement>('[data-form-id]');
  nodes.forEach((el) => {
    createRoot(el).render(
      <StrictMode>
        <ErrorBoundary FallbackComponent={ErrorFallback}>
          <App
            location={el.dataset.location ?? ''}
            presets={el.dataset.presets}
            action={el.dataset.action}
            allowHtmlDisclaimer={el.dataset.allowHtml === 'true'}
          />
        </ErrorBoundary>
      </StrictMode>
    );
  });
  return nodes.length;
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountForms());
  else mountForms();
}
