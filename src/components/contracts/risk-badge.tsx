import { cn } from "@/lib/utils";
import { RISK_COLORS, RISK_LEVEL_LABELS } from "@/lib/constants";
import type { RiskLevel } from "@/types/domain";

interface RiskBadgeProps {
  level: RiskLevel;
  score: number;
  className?: string;
}

export function RiskBadge({ level, score, className }: RiskBadgeProps) {
  const colors = RISK_COLORS[level];

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", className)}
      style={{ backgroundColor: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: colors.dot }}
      />
      {RISK_LEVEL_LABELS[level]} · {score}分
    </span>
  );
}

interface RiskBarProps {
  high: number;
  medium: number;
  low: number;
  info: number;
  className?: string;
}

export function RiskBar({ high, medium, low, info, className }: RiskBarProps) {
  const total = high + medium + low + info || 1;

  return (
    <div className={cn("flex gap-0.5 h-2 rounded-full overflow-hidden", className)}>
      {high > 0 && (
        <div
          className="h-full"
          style={{ width: `${(high / total) * 100}%`, backgroundColor: RISK_COLORS.high.dot }}
        />
      )}
      {medium > 0 && (
        <div
          className="h-full"
          style={{ width: `${(medium / total) * 100}%`, backgroundColor: RISK_COLORS.medium.dot }}
        />
      )}
      {low > 0 && (
        <div
          className="h-full"
          style={{ width: `${(low / total) * 100}%`, backgroundColor: RISK_COLORS.low.dot }}
        />
      )}
      {info > 0 && (
        <div
          className="h-full"
          style={{ width: `${(info / total) * 100}%`, backgroundColor: RISK_COLORS.info.dot }}
        />
      )}
    </div>
  );
}
