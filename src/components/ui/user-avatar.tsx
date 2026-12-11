import { cn } from "@/lib/utils";

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClass = {
  sm: "h-5 w-5 text-[10px]",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
};

/** 统一头像渲染：有头像显示图片，没有则显示名字首字。 */
export function UserAvatar({ src, name, size = "md", className }: UserAvatarProps) {
  const label = name || "创客";
  const base = cn(
    "shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-brand-100 to-indigo-100 font-semibold text-brand-700",
    sizeClass[size],
    className,
  );

  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img loading="lazy" decoding="async" src={src} alt={`${label} 的头像`} className={cn(base, "object-cover")} />;
  }

  return <span className={cn(base, "flex items-center justify-center")}>{label.slice(0, 1).toUpperCase()}</span>;
}
