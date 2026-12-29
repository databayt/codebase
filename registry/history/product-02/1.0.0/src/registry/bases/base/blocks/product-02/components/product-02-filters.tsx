import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Checkbox } from "@/components/ui/checkbox"
import type {
  Product02Group,
  Product02Selected,
} from "@/registry/bases/base/blocks/product-02/components/product-02"

/** Collapsible checkbox groups, all open to start. */
export function Product02Filters({
  groups,
  selected,
  onSelectedChange,
}: {
  groups: Product02Group[]
  selected: Product02Selected
  onSelectedChange: (selected: Product02Selected) => void
}) {
  return (
    <Accordion multiple defaultValue={groups.map((group) => group.id)}>
      {groups.map((group) => {
        const chosen = selected[group.id] ?? []
        return (
          <AccordionItem key={group.id} value={group.id}>
            <AccordionTrigger className="hover:no-underline">{group.label}</AccordionTrigger>
            <AccordionContent>
              <div role="group" aria-label={group.label}>
                {group.options.map((option) => (
                  <label
                    key={option.id}
                    className="flex min-h-9 cursor-pointer items-center gap-2.5 px-1"
                  >
                    <Checkbox
                      checked={chosen.includes(option.id)}
                      onCheckedChange={(checked) =>
                        onSelectedChange({
                          ...selected,
                          [group.id]: checked
                            ? [...chosen, option.id]
                            : chosen.filter((value) => value !== option.id),
                        })
                      }
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
