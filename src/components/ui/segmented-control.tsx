"use client"

import { ToggleGroup } from "@base-ui/react/toggle-group"
import { Toggle } from "@base-ui/react/toggle"

import { cn } from "@/lib/utils"

function SegmentedControlRoot({
  className,
  ...props
}: ToggleGroup.Props) {
  return (
    <ToggleGroup
      data-slot="segmented-control"
      className={cn(
        "inline-flex w-full items-center rounded-lg bg-muted p-1 text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function SegmentedControlItem({
  className,
  ...props
}: Toggle.Props) {
  return (
    <Toggle
      data-slot="segmented-control-item"
      className={cn(
        "inline-flex flex-1 cursor-pointer items-center justify-center rounded-md border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm",
        className
      )}
      {...props}
    />
  )
}

const SegmentedControl = {
  Root: SegmentedControlRoot,
  Item: SegmentedControlItem,
}

export { SegmentedControl, SegmentedControlRoot, SegmentedControlItem }
