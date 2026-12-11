export type ArticleItem = {
  title: string
  description: string
  href: string
  image: string
  author: string
  date: string
}

/** Featured card: wide image above title, excerpt and byline. */
export function ArticleCard({ article }: { article: ArticleItem }) {
  return (
    <a
      href={article.href}
      className="group flex h-full flex-col gap-4 rounded-2xl p-3 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="aspect-[3/2] overflow-hidden rounded-xl bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={article.image}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold text-balance">{article.title}</h3>
        <p className="line-clamp-3 text-sm text-muted-foreground">
          {article.description}
        </p>
        <p className="text-xs text-muted-foreground">
          {article.author}
          <span aria-hidden="true"> · </span>
          {article.date}
        </p>
      </div>
    </a>
  )
}

/** Recent row: small thumbnail beside title, excerpt and byline. */
export function ArticleRow({ article }: { article: ArticleItem }) {
  return (
    <a
      href={article.href}
      className="group flex gap-4 rounded-xl p-2 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:gap-8"
    >
      <div className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-muted md:h-36 md:w-44">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={article.image}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <strong className="line-clamp-2 font-semibold md:text-xl">
          {article.title}
        </strong>
        <p className="line-clamp-2 text-sm text-muted-foreground md:line-clamp-3 md:text-base">
          {article.description}
        </p>
        <p className="mt-auto text-xs text-muted-foreground md:text-sm">
          {article.author}
          <span aria-hidden="true"> · </span>
          {article.date}
        </p>
      </div>
    </a>
  )
}
