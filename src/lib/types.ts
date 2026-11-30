export type InputValues = Record<string, number | string>;
export type Field = {
  key: string;
  label: string;
  type?: 'number' | 'date' | 'select';
  value: number | string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { value: string; label: string }[];
};
export type Metric = { label: string; value: number; unit?: string; digits?: number };
export type Result = {
  metrics: Metric[];
  series?: { label: string; value: number }[];
  note?: string;
};
export type Tool = {
  slug: string;
  title: string;
  short: string;
  category: string;
  description: string;
  fields: Field[];
  method: string;
  assumptions: string;
  example: string;
  explanation: string;
  sources: { label: string; url: string }[];
  updated: string;
  kind: 'calculation' | 'scenario';
  calculate: (v: InputValues) => Result;
};
