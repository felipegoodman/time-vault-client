"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import {
  Button as ButtonPrimitive,
  composeRenderProps,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Popover,
  Select as SelectPrimitive,
  SelectValue as SelectValuePrimitive,
  type ListBoxSectionProps,
  type SelectProps,
  type SelectValueProps,
} from "react-aria-components"
import { cn } from "cn"

function Select<T extends object, M extends "single" | "multiple" = "single">({
  className,
  ...props
}: SelectProps<T, M>) {
  return (
    <SelectPrimitive
      data-slot="select"
      className={cn("w-fit", className)}
      {...props}
    />
  )
}

function SelectGroup<T extends object>({
  className,
  ...props
}: ListBoxSectionProps<T>) {
  return (
    <ListBoxSection
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  )
}

function SelectValue<T extends object>({
  className,
  ...props
}: SelectValueProps<T>) {
  return (
    <SelectValuePrimitive
      data-slot="select-value"
      className={cn("line-clamp-1", className)}
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ButtonPrimitive>, "children"> & {
  children?: React.ReactNode
}) {
  return (
    <ButtonPrimitive
      data-slot="select-trigger"
      className={cn(
        "flex h-8 w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
    </ButtonPrimitive>
  )
}

function SelectContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Popover> & {
  children?: React.ReactNode
}) {
  return (
    <Popover
      data-slot="select-content"
      offset={4}
      placement="bottom start"
      className={cn(
        "relative z-50 max-h-72 min-w-(--trigger-width) origin-(--trigger-anchor-point) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10",
        className,
      )}
      {...props}
    >
      <ListBox
        data-slot="select-list"
        className="max-h-[inherit] overflow-x-hidden overflow-y-auto p-1 outline-hidden"
      >
        {children}
      </ListBox>
    </Popover>
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ListBoxItem>) {
  return (
    <ListBoxItem
      data-slot="select-item"
      textValue={typeof children === "string" ? children : undefined}
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-focused:bg-muted",
        className,
      )}
      {...props}
    >
      {composeRenderProps(children, (children, { isSelected }) => (
        <>
          <span className="shrink-0 whitespace-nowrap">{children}</span>
          <span className="absolute right-2 flex size-3.5 items-center justify-center">
            {isSelected ? <CheckIcon className="size-4" /> : null}
          </span>
        </>
      ))}
    </ListBoxItem>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
}

