import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#c59b4e]/50 bg-[#273e14]/70 text-[#f4f1ea]",
        gold: "border-[#c59b4e] bg-[#c59b4e]/15 text-[#f0d891]",
        outline: "border-[#f4f1ea]/25 text-[#f4f1ea]/80",
        destructive: "border-red-400/40 bg-red-950/60 text-red-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
