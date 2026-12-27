import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-base text-slate-800 shadow-xs transition-[color,box-shadow,border-color] outline-none selection:bg-[#0F2D6B] selection:text-white placeholder:text-slate-400 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-[#0F2D6B]/50 focus-visible:ring-[3px] focus-visible:ring-[#0F2D6B]/15",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
