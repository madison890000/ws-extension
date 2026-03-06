import type { ReactNode } from 'react';

interface FeaturePanelProps {
  title: string;
  subtitle?: string;
  testId: string;
  children: ReactNode;
}

export function FeaturePanel({ title, subtitle, testId, children }: FeaturePanelProps): JSX.Element {
  return (
    <section
      style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, marginTop: 12 }}
      data-testid={testId}
    >
      <div style={{ fontWeight: 700 }}>{title}</div>
      {subtitle ? <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 8 }}>{subtitle}</div> : null}
      {children}
    </section>
  );
}