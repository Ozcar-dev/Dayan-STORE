import { Link } from 'react-router-dom'
import { StitchCircle } from '@/components/ui/StitchCircle'
import { Skeleton } from '@/components/ui/skeleton'
import { CATEGORIES } from '@/constants/categories'
import { cn } from '@/lib/utils'
import type { Product } from '@/types'

interface CategoryTilesProps {
  products: Product[]
  loading: boolean
}

export function CategoryTiles({ products, loading }: CategoryTilesProps) {
  const lastIndex = CATEGORIES.length - 1
  const oddCount = CATEGORIES.length % 2 === 1

  return (
    <section
      id="categories"
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
    >
      <h2 className="text-3xl font-semibold text-primary">Shop by category</h2>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {CATEGORIES.map((category, index) => {
          const count = products.filter(
            (product) => product.category === category.slug,
          ).length

          return (
            <Link
              key={category.slug}
              to={`/shop?category=${category.slug}`}
              style={{ animationDelay: `${index * 70}ms` }}
              className={cn(
                'group relative flex min-h-36 min-w-0 animate-rise flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-4 transition duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-lg sm:min-h-40 sm:p-5',
                oddCount && index === lastIndex && 'col-span-2 lg:col-span-1',
              )}
            >
              <StitchCircle
                className="-bottom-8 -right-8 h-28 w-28 bg-accent/25 transition-transform duration-500 group-hover:scale-125 group-hover:bg-primary/15"
                ringClassName="border-primary/25"
              />

              <div className="relative">
                <p className="font-heading text-2xl font-semibold leading-tight group-hover:text-primary sm:text-[1.65rem]">
                  {category.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {category.blurb}
                </p>
              </div>

              <div className="relative mt-3">
                {loading ? (
                  <Skeleton className="h-6 w-20 rounded-full" />
                ) : (
                  <span className="inline-block rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-primary">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}