import type { FieldConfig } from '../types';
import { type FieldRegistry } from './FieldShell';
interface Props {
    field: FieldConfig;
    error?: string;
    registry?: FieldRegistry;
}
export default function FieldControl({ field: config, error, registry }: Props): import("react").JSX.Element;
export {};
