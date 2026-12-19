import { ErrorBoundary } from 'react-error-boundary';
import useFormData from './hooks/useFormData';
import ErrorFallback from './components/ErrorFallback';
import Form from './components/Form';
import Loader from './Loader';
import './styles/forms.css';

export interface AppProps {
  location: string;
  presets?: string;
  allowHtmlDisclaimer?: boolean;
  action?: string;
}

function parsePresets(raw?: string) {
  if (!raw) return undefined;
  try { return JSON.parse(raw); } catch { return undefined; }
}

const App = ({ location, presets, allowHtmlDisclaimer, action }: AppProps) => {
  const { config, error, isLoading } = useFormData(location);
  if (error) throw error;
  if (isLoading || !config) return <Loader />;
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <Form config={config} action={action} presets={parsePresets(presets)} allowHtmlDisclaimer={allowHtmlDisclaimer} />
    </ErrorBoundary>
  );
};

export default App;
