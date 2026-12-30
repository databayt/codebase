import { LogOutIcon, SettingsIcon, UserIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Dashboard02Dictionary } from "@/registry/bases/base/blocks/dashboard-02/components/dashboard-02"

const menuIcons = { profile: UserIcon, settings: SettingsIcon, signOut: LogOutIcon }

export type Dashboard02MenuKey = keyof typeof menuIcons

export function Dashboard02Account({
  dictionary,
  dir,
  onSelect,
}: {
  dictionary: Dashboard02Dictionary
  dir: "ltr" | "rtl"
  onSelect?: (key: Dashboard02MenuKey) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={dictionary.account}
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar size="lg">
          <AvatarFallback className="font-medium">
            {dictionary.user.initials}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent dir={dir} align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <span className="block truncate text-sm font-medium text-foreground">
              {dictionary.user.name}
            </span>
            <bdi className="block truncate">{dictionary.user.email}</bdi>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {(Object.keys(menuIcons) as (Dashboard02MenuKey)[]).map(
          (key) => {
            const Icon = menuIcons[key]
            return (
              <DropdownMenuItem
                key={key}
                className="min-h-10"
                onClick={() => onSelect?.(key)}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(key === "signOut" && "rtl:rotate-180")}
                />
                {dictionary.menu[key]}
              </DropdownMenuItem>
            )
          }
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
