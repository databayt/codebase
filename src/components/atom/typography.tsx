import * as React from "react"

import { cn } from "@/lib/utils"

/** Typography: <h1> styled with the shadcn typography scale. */
export function H1({ className, ...props }: React.ComponentProps<"h1">) {
  return <h1 className={cn("scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl", className)} {...props} />
}

/** Typography: <h2> styled with the shadcn typography scale. */
export function H2({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 className={cn("scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0", className)} {...props} />
}

/** Typography: <h3> styled with the shadcn typography scale. */
export function H3({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("scroll-m-20 text-2xl font-semibold tracking-tight", className)} {...props} />
}

/** Typography: <h4> styled with the shadcn typography scale. */
export function H4({ className, ...props }: React.ComponentProps<"h4">) {
  return <h4 className={cn("scroll-m-20 text-xl font-semibold tracking-tight", className)} {...props} />
}

/** Typography: <p> styled with the shadcn typography scale. */
export function P({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("leading-7 [&:not(:first-child)]:mt-6", className)} {...props} />
}

/** Typography: <blockquote> styled with the shadcn typography scale. */
export function Blockquote({ className, ...props }: React.ComponentProps<"blockquote">) {
  return <blockquote className={cn("mt-6 border-s-2 ps-6 italic [&>*]:text-muted-foreground", className)} {...props} />
}

/** Typography: <code> styled with the shadcn typography scale. */
export function InlineCode({ className, ...props }: React.ComponentProps<"code">) {
  return <code className={cn("relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm", className)} {...props} />
}

/** Typography: <p> styled with the shadcn typography scale. */
export function Lead({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xl text-muted-foreground", className)} {...props} />
}

/** Typography: <div> styled with the shadcn typography scale. */
export function Large({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-lg font-semibold", className)} {...props} />
}

/** Typography: <small> styled with the shadcn typography scale. */
export function Small({ className, ...props }: React.ComponentProps<"small">) {
  return <small className={cn("text-sm leading-none font-medium", className)} {...props} />
}

/** Typography: <p> styled with the shadcn typography scale. */
export function Muted({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />
}

/** Typography: <ul> styled with the shadcn typography scale. */
export function List({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("my-6 ms-6 list-disc [&>li]:mt-2", className)} {...props} />
}
