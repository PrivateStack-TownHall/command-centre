import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-[#0F2D6B] text-white [a&]:hover:bg-[#0B2252]",
        secondary:
          "bg-slate-100 text-slate-700 [a&]:hover:bg-slate-200",
        destructive:
          "bg-rose-50 text-rose-700 border-rose-200/80 [a&]:hover:bg-rose-100",
        success:
          "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        warning:
          "bg-amber-50 text-amber-700 border-amber-200/80",
        info:
          "bg-blue-50 text-blue-700 border-blue-200/80",
        purple:
          "bg-violet-50 text-violet-700 border-violet-200/80",
        outline:
          "border-slate-200 text-slate-700 bg-white [a&]:hover:bg-slate-50",
        ghost: "[a&]:hover:bg-slate-100 [a&]:hover:text-slate-900",
        link: "text-[#0F2D6B] underline-offset-4 [a&]:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
