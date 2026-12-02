import { ProductGrid } from '@/components/sections/ProductGrid'
import { ProductsError } from '@/components/sections/ProductsError'
import { ShopFilters } from '@/components/sections/ShopFilters'
import { ShopSkeleton } from '@/components/sections/ShopSkeleton'
import { PageHeader } from '@/components/ui/PageHeader'
import { useProductFilters } from '@/hooks/use-product-filters'
import { useProducts } from '@/hooks/use-products'

export default function Shop() {
  const { products, isLoading, isError, refetch } = useProducts()
  const { query, category, filtered, setQuery, setCategory, clearFilters } =
    useProductFilters(products)

  if (isLoading) return <ShopSkeleton />

  const subtitle = isError
    ? 'Dresses, jeans, two-piece sets, bags and tops.'
    : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`

  return (
    <>
      <PageHeader title="Shop" subtitle={subtitle} scene="gown" />

      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {isError ? (
          <ProductsError onRetry={() => void refetch()} />
        ) : (
          <>
            <ShopFilters
              query={query}
              category={category}
              onQueryChange={setQuery}
              onCategoryChange={setCategory}
            />

            <div className="mt-8">
              <ProductGrid
                products={filtered}
                query={query}
                onClear={clearFilters}
              />
            </div>
          </>
        )}
      </section>
    </>
  )
}