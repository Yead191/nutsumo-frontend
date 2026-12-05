import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { REVIEW_CRITERIA, type ReviewCriteriaScores as CriteriaScores } from "@/lib/reviewCriteria";

type Scores = CriteriaScores;

/**
 * Five-criteria scores as small bars. Pass a single review (its fields) or
 * per-criterion averages ({ qualityRating: 4.6, ... }). Unscored criteria are
 * hidden; renders nothing when none are scored.
 */
export function ReviewCriteriaScores({
  scores,
  className,
  compact,
}: {
  scores: Scores | null | undefined;
  className?: string;
  compact?: boolean;
}) {
  if (!scores) return null;
  const rows = REVIEW_CRITERIA.map((c) => ({ ...c, value: scores[c.key] })).filter(
    (r): r is typeof r & { value: number } => typeof r.value === "number" && r.value > 0,
  );
  if (rows.length === 0) return null;

  return (
    <dl className={cn(compact ? "space-y-1" : "space-y-1.5", className)}>
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-2">
          <dt className={cn("truncate text-copy", compact ? "text-[11px]" : "text-xs")}>{row.label}</dt>
          <dd className="h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
            <span
              className="block h-full rounded-full bg-amber-400"
              style={{ width: `${Math.min(100, (row.value / 5) * 100)}%` }}
            />
          </dd>
          <dd className={cn("flex items-center gap-0.5 font-semibold tabular-nums text-title", compact ? "text-[11px]" : "text-xs")}>
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {row.value.toFixed(1)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
