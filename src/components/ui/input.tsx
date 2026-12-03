import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[#c59b4e]/35 bg-[#121610] px-3.5 py-2 text-sm text-[#f4f1ea] placeholder:text-[#f4f1ea]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c59b4e] disabled:cursor-not-allowed disabled:opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
