import { cn } from "@/lib/utils"

interface UsageProgressBarProps {
  percent: number | null | undefined
  isOverLimit?: boolean
  hasNonZeroUsage?: boolean
  className?: string
  barClassName?: string
}

export function UsageProgressBar({
  percent,
  isOverLimit = false,
  hasNonZeroUsage = false,
  className,
  barClassName,
}: UsageProgressBarProps) {
  const safePercent =
    typeof percent === "number" && Number.isFinite(percent)
      ? Math.max(0, Math.min(100, percent))
      : 0

  const visualWidth =
    safePercent > 0 ? Math.max(2, safePercent) : hasNonZeroUsage ? 2 : 0

  const toneClass =
    isOverLimit || safePercent >= 90
      ? "bg-rose-500"
      : safePercent >= 75
        ? "bg-amber-500"
        : "bg-emerald-500"

  return (
    <div
      className={cn(
        "h-2 w-full rounded-full bg-muted overflow-hidden",
        className
      )}
      role="progressbar"
      aria-valuenow={safePercent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          toneClass,
          barClassName
        )}
        style={{ width: `${visualWidth}%` }}
      />
    </div>
  )
}
