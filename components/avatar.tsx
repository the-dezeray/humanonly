import { avatarStyle, initials } from "@/lib/utils";

export function Avatar({
  name,
  hue,
  size = 40,
  className,
}: {
  name: string;
  hue: number;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`avatar ${className ?? ""}`}
      style={{
        ...avatarStyle(hue),
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.32)),
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
