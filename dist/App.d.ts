import './styles/forms.css';
export interface AppProps {
    location: string;
    presets?: string;
    allowHtmlDisclaimer?: boolean;
    action?: string;
}
declare const App: ({ location, presets, allowHtmlDisclaimer, action }: AppProps) => import("react").JSX.Element;
export default App;
