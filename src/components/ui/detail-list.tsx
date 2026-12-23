import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface DetailListProps {
  children: ReactNode;
  className?: string;
}

export function DetailList({ children, className }: DetailListProps) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {children}
    </dl>
  );
}

export interface DetailItemProps {
  etiqueta: string;
  children: ReactNode;
  className?: string;
}

export function DetailItem({ etiqueta, children, className }: DetailItemProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {etiqueta}
      </dt>
      <dd className="mt-1 text-sm text-navy-900">{children}</dd>
    </div>
  );
}
