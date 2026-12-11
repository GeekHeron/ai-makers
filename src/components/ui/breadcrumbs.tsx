import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="面包屑导航" className="flex flex-wrap items-center gap-1 text-xs text-ink-400">
      <Link href="/" className="transition hover:text-brand-600">首页</Link>
      {items.map((item) => (
        <span key={`${item.name}-${item.href ?? ""}`} className="inline-flex items-center gap-1">
          <ChevronRight className="h-3 w-3" />
          {item.href ? <Link href={item.href} className="transition hover:text-brand-600">{item.name}</Link> : <span className="text-ink-600">{item.name}</span>}
        </span>
      ))}
    </nav>
  );
}
