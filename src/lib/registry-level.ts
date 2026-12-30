import { type RegistryItem } from "shadcn/schema"

// Templates and blocks are both `registry:block` to the shadcn CLI. A template
// is a page to copy; a block carries logic, installs without a page, and is
// tagged `meta: { level: "block" }` in _registry.ts.
type Item = Pick<RegistryItem, "type" | "meta">

export const isBlock = (item: Item) =>
  item.type === "registry:block" && item.meta?.level === "block"

export const isTemplate = (item: Item) =>
  item.type === "registry:block" && item.meta?.level !== "block"
