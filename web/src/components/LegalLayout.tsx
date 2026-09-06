import type { ReactNode } from 'react';

export default function LegalLayout({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-400">Last updated: {updatedAt}</p>
      <div className="prose-legal mt-6 space-y-6 text-sm leading-relaxed text-slate-600 [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-2">
        {children}
      </div>
    </div>
  );
}
