import type { Metadata } from 'next';
import './fonts.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kifayah — Ready Before It Happens',
  description:
    'We help young Malaysian Muslims master Islamic funeral procedures by practising real scenarios and verified steps before loss happens.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-parchment text-ink font-sans selection:bg-sage-soft selection:text-sage">
        {children}
      </body>
    </html>
  );
}

