import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Page-level heading block: kicker, title, optional description.
 * Not a shadcn primitive — it is the storefront/admin section pattern built
 * from semantic tokens so it inherits light and dark themes automatically.
 */
export function SectionHeading({
  kicker,
  title,
  description,
  className,
}: {
  kicker?: string;
  title: string;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {kicker && (
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{kicker}</p>
      )}
      <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      {description && <p className="max-w-xl text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}
