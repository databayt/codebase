"use client"

import * as React from "react"
import Link from "next/link"
import { EllipsisIcon, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface ActionMenuProps {
  children: React.ReactNode
  align?: "start" | "center" | "end"
  /** Accessible name of the three-dot button. */
  label?: string
  className?: string
}

/** Three-dot row menu for tables and cards. */
export function ActionMenu({ children, align = "end", label = "Open menu", className }: ActionMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} className={className} />}>
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-auto min-w-40">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export interface ActionMenuItemProps {
  label: string
  icon?: LucideIcon
  /** Renders the item as a link. */
  href?: string
  onClick?: () => void
  variant?: "default" | "destructive"
  disabled?: boolean
}

export function ActionMenuItem({ label, icon: Icon, href, onClick, variant, disabled }: ActionMenuItemProps) {
  return (
    <DropdownMenuItem
      variant={variant}
      disabled={disabled}
      onClick={onClick}
      render={href ? <Link href={href} /> : undefined}
    >
      {Icon && <Icon />}
      {label}
    </DropdownMenuItem>
  )
}
