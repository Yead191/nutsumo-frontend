import { cn } from "@/lib/cn";

// `cn` is plain clsx (no tailwind-merge), so a caller's padding classes would
// otherwise compete with the defaults in CSS source order. Only apply the
// default padding when the caller didn't pass any of their own.
const PADDING_CLASS = /(^|\s)(?:[a-z0-9[\]-]+:)*p[xytrbl]?-/;

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const hasCustomPadding = className ? PADDING_CLASS.test(className) : false;

  return (
    <div
      className={cn(
        "rounded-[24px] border border-line/80 bg-white shadow-xs transition-all duration-300 hover:shadow-md",
        !hasCustomPadding && "p-6 sm:p-7",
        className,
      )}
    >
      {children}
    </div>
  );
}
