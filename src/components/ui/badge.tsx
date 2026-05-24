import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-gray-100 text-gray-800",
        secondary: "bg-gray-50 text-gray-600 border border-gray-200",
        success: "bg-emerald-50 text-emerald-800 border border-emerald-200",
        warning: "bg-amber-50 text-amber-800 border border-amber-200",
        error: "bg-red-50 text-red-800 border border-red-200",
        info: "bg-blue-50 text-blue-800 border border-blue-200",
        "risk-high": "bg-red-50 text-red-800 border border-red-200",
        "risk-medium": "bg-amber-50 text-amber-800 border border-amber-200",
        "risk-low": "bg-emerald-50 text-emerald-800 border border-emerald-200",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
