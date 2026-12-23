import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Dialog, DialogContent } from "@/components/ui/dialog"

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive>>} ref
 */
function CommandBase({ className, ...props }, ref) {
  return (
    <CommandPrimitive
      ref={ref}
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
        className
      )}
      {...props} />
  );
}

const Command = React.forwardRef(CommandBase)
Command.displayName = CommandPrimitive.displayName

/**
 * @param {import("react").ComponentProps<typeof Dialog> & { children?: import("react").ReactNode }} props
 */
function CommandDialog({ children, ...props }) {
  return (
    <Dialog {...props}>
      <DialogContent className="overflow-hidden p-0">
        <Command
          className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.Input>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.Input>>} ref
 */
function CommandInputBase({ className, ...props }, ref) {
  return (
    <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
      <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
      <CommandPrimitive.Input
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props} />
    </div>
  );
}

const CommandInput = React.forwardRef(CommandInputBase)
CommandInput.displayName = CommandPrimitive.Input.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.List>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.List>>} ref
 */
function CommandListBase({ className, ...props }, ref) {
  return (
    <CommandPrimitive.List
      ref={ref}
      className={cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className)}
      {...props} />
  );
}

const CommandList = React.forwardRef(CommandListBase)
CommandList.displayName = CommandPrimitive.List.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.Empty>>} ref
 */
function CommandEmptyBase(props, ref) {
  return (
    <CommandPrimitive.Empty ref={ref} className="py-6 text-center text-sm" {...props} />
  );
}

const CommandEmpty = React.forwardRef(CommandEmptyBase)
CommandEmpty.displayName = CommandPrimitive.Empty.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.Group>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.Group>>} ref
 */
function CommandGroupBase({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Group
      ref={ref}
      className={cn(
        "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
        className
      )}
      {...props} />
  );
}

const CommandGroup = React.forwardRef(CommandGroupBase)
CommandGroup.displayName = CommandPrimitive.Group.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.Separator>>} ref
 */
function CommandSeparatorBase({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Separator ref={ref} className={cn("-mx-1 h-px bg-border", className)} {...props} />
  );
}

const CommandSeparator = React.forwardRef(CommandSeparatorBase)
CommandSeparator.displayName = CommandPrimitive.Separator.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<typeof CommandPrimitive.Item>} props
 * @param {import("react").ForwardedRef<import("react").ElementRef<typeof CommandPrimitive.Item>>} ref
 */
function CommandItemBase({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex cursor-default gap-2 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        className
      )}
      {...props} />
  );
}

const CommandItem = React.forwardRef(CommandItemBase)
CommandItem.displayName = CommandPrimitive.Item.displayName

/**
 * @param {import("react").ComponentPropsWithoutRef<"span">} props
 */
function CommandShortcut({ className, ...props }) {
  return (
    <span
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props} />
  );
}
CommandShortcut.displayName = "CommandShortcut"

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}