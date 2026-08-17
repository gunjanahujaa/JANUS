import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Agent Security Gateway — Enterprise Threat Protection',
  description: 'Next-Generation AI Agent Security Gateway — Real-time Prompt Inspection, Multi-Model LLM Guardrails, & Human-in-the-Loop Policy Enforcement.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
