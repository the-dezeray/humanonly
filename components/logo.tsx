import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="logo-mark-svg"
    >
      <rect width="64" height="64" rx="16" fill="currentColor" />
      <circle cx="32" cy="32" r="17" stroke="var(--logo-accent, #d8ff4a)" strokeWidth="2.4" />
      <circle
        cx="32"
        cy="32"
        r="9.5"
        stroke="var(--logo-accent, #d8ff4a)"
        strokeWidth="2.4"
        opacity=".72"
      />
      <path
        d="M24 43c2.7-6.8 2.2-12.8-1.4-18M42 43c-2.7-6.8-2.2-12.8 1.4-18"
        stroke="var(--logo-accent, #d8ff4a)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity=".45"
      />
      <circle cx="32" cy="32" r="3.1" fill="var(--logo-accent, #d8ff4a)" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className={cn("logo", className)} aria-label="HumanOnly home">
      <span className="logo-mark">
        <LogoMark size={30} />
      </span>
      {!compact && <span className="logo-word">HumanOnly</span>}
    </Link>
  );
}
