import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl border-[1.5px] border-ink/10 bg-cream",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
