import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-xl border border-[#c59b4e]/35 bg-[#121610] px-3.5 py-2.5 text-sm text-[#f4f1ea] placeholder:text-[#f4f1ea]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c59b4e] disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
