import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TableProps {
  children: ReactNode;
  className?: string;
}

export function Table({ children, className }: TableProps) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-line bg-white",
        className,
      )}
    >
      <table className="w-full min-w-[640px] text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export interface ThProps {
  children?: ReactNode;
  className?: string;
}

export function Th({ children, className }: ThProps) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500",
        className,
      )}
    >
      {children}
    </th>
  );
}

export interface TdProps {
  children?: ReactNode;
  className?: string;
}

export function Td({ children, className }: TdProps) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-middle text-slate-700",
        className,
      )}
    >
      {children}
    </td>
  );
}
