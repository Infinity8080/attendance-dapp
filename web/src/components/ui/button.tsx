import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Dark frosted pane: a touch of the page shows through.
        default:
          "border border-white/15 bg-foreground/85 text-primary-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.16),0_10px_24px_-14px_hsl(0_0%_12%/0.5)] backdrop-blur-xl hover:bg-foreground/95",
        destructive:
          "bg-destructive/90 text-destructive-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.25)] backdrop-blur-xl hover:bg-destructive",
        // Light frosted pane for the quiet actions.
        outline:
          "border border-white/70 bg-white/55 text-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.65)] backdrop-blur-xl backdrop-saturate-150 hover:bg-white/75",
        secondary:
          "bg-white/45 text-secondary-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.55)] backdrop-blur-md hover:bg-white/65",
        ghost: "hover:bg-white/55",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
