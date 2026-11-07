import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-inset",
  {
    variants: {
      variant: {
        default: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
        success: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
        warning: "bg-amber-400/10 text-amber-300 ring-amber-400/25",
        destructive: "bg-berry-400/10 text-berry-400 ring-berry-400/30",
        violet: "bg-violette-400/10 text-violette-300 ring-violette-400/25",
        outline: "bg-white/5 text-ink-300 ring-line/80",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type BadgeVariant = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;

interface BadgeProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({ className, variant, asChild = false, ...props }: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
