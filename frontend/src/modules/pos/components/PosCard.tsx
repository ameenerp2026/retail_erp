import type { ReactNode } from "react";

type PosCardProps = { title: string; children: ReactNode };

export default function PosCard({ title, children }: PosCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <h2 className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-800">
        {title}
      </h2>
      <div className="p-5">{children}</div>
    </section>
  );
}
