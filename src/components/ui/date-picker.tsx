import * as React from "react"
import { cn } from "@/lib/utils"

interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type="date"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-[var(--input)] bg-[var(--brand-surface-hover)] px-2.5 py-1 text-base text-white transition-colors outline-none placeholder:text-[var(--muted-foreground)] focus-visible:border-brand-accent focus-visible:ring-3 focus-visible:ring-brand-accent/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-500 aria-invalid:ring-3 aria-invalid:ring-red-500/20 md:text-sm",
        className
      )}
      {...props}
      ref={ref}
    />
  )
)
DatePicker.displayName = "DatePicker"

export { DatePicker }
