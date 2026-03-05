import { createRoot } from 'react-dom/client';

function OptionsApp(): JSX.Element {
  return (
    <main style={{ fontFamily: 'sans-serif', padding: 16 }}>
      <h1>WhatsUp+ Greenfield Options</h1>
      <p>React-first options surface ready for per-feature settings and migrations.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<OptionsApp />);
