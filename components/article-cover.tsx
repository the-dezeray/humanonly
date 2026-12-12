import { cn } from "@/lib/utils";

export function ArticleCover({
  variant,
  code,
  className,
  children,
}: {
  variant: string;
  code?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("cover-art", `cover-${variant}`, className)} aria-hidden="true">
      <span className="cover-wash" />
      <span className="cover-orb" />
      <span className="cover-ring cover-ring-a" />
      <span className="cover-ring cover-ring-b" />
      <span className="cover-line cover-line-a" />
      <span className="cover-line cover-line-b" />
      <span className="cover-grid" />
      {code && <span className="cover-mono">{code}</span>}
      {children}
    </div>
  );
}
