export type MathMode = 'text' | 'inline' | 'display';

export interface MathScanResult {
  mode: MathMode;
  inComment: boolean;
}

export interface Snippet {
  id: string;
  trigger: string;
  replacement: string;
  options: string;
  enabled: boolean;
  category?: string;
  priority?: number;
  description?: string;
}

export interface ExtensionSettings {
  enabled: boolean;
  showStatusBadge: boolean;
  showTabstopMarkers: boolean;
  autoFraction: boolean;
  snippets: Snippet[];
}

export const BRIDGE_EVENTS = {
  CONFIG_UPDATE: 'oms:config-update',
  REQUEST_CONFIG: 'oms:request-config',
} as const;
