import type { FormConfig } from '../types';
export default function useFormData(location: string): {
    config: FormConfig | null;
    error: Error | null;
    isLoading: boolean;
};
