import { lazy, Suspense, useState } from 'react'
import type { SceneKind } from '@/components/three/Showcase'
import { StitchCircle } from '@/components/ui/StitchCircle'
import { cn } from '@/lib/utils'

const Showcase = lazy(() =>
  import('@/components/three/Showcase').then((module) => ({
    default: module.Showcase,
  })),
)

interface PageHeaderProps {
  title: string
  subtitle?: string
  scene?: SceneKind
}

export function PageHeader({ title, subtitle, scene }: PageHeaderProps) {
  const [ready, setReady] = useState(false)

  return (
    <div className="relative overflow-hidden bg-secondary">
      <div className={cn('transition-opacity duration-700', ready && 'opacity-0')}>
        <StitchCircle className="-right-16 -top-20 h-64 w-64 bg-accent/30 sm:h-80 sm:w-80" />
      </div>

      {scene && (
        <div
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 z-0 w-36 transition-opacity duration-700 sm:w-60 md:w-72',
            ready ? 'opacity-100' : 'opacity-0',
          )}
        >
          <Suspense fallback={null}>
            <Showcase kind={scene} onReady={() => setReady(true)} />
          </Suspense>
        </div>
      )}

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl font-semibold text-primary sm:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-60 text-lg text-muted-foreground sm:max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}