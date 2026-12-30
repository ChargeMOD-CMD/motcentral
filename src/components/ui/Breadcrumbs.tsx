import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  dark = false,
}: {
  items: BreadcrumbItem[];
  dark?: boolean;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol
        className={`flex flex-wrap items-center gap-1.5 text-xs font-medium ${
          dark ? "text-slate-300" : "text-slate-500"
        }`}
      >
        <li>
          <Link
            href="/"
            className={`inline-flex items-center gap-1 transition ${
              dark ? "hover:text-white" : "hover:text-[#004AA3]"
            }`}
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.label} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className={`transition ${
                    dark ? "hover:text-white" : "hover:text-[#004AA3]"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={dark ? "font-semibold text-white" : "font-semibold text-[#161616]"}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
