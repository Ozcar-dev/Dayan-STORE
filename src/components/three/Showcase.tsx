import { useEffect, useRef } from 'react'
import type * as T from 'three'
import { makeRandom } from '@/lib/seeded'
import { cn } from '@/lib/utils'

export type SceneKind =
  | 'gown'
  | 'bag'
  | 'heart'
  | 'gift'
  | 'gem'
  | 'pearls'
  | 'envelope'
  | 'spool'

type Three = typeof import('three')
type EnvClass = typeof import('three/addons/environments/RoomEnvironment.js').RoomEnvironment

interface ShowcaseProps {
  kind: SceneKind
  hero?: boolean
  className?: string
  onReady?: () => void
}

const ROSE = '#e0527d'
const RASPBERRY = '#ad2e56'
const BLUSH = '#f4b6c2'
const GOLD = '#d9a441'
const PEARL = '#fff7f2'

const FIT: Record<SceneKind, number> = {
  gown: 1,
  bag: 1,
  heart: 1,
  gift: 1.15,
  gem: 1,
  pearls: 1.35,
  envelope: 1.3,
  spool: 1.7,
}

const GEMS = [
  { u: 0.14, v: 0.62, size: 0.3, color: ROSE, speed: 0.7 },
  { u: 0.9, v: -0.45, size: 0.24, color: GOLD, speed: -0.5 },
  { u: 0.28, v: -0.7, size: 0.2, color: BLUSH, speed: 0.9 },
  { u: 0.82, v: 0.7, size: 0.18, color: RASPBERRY, speed: -0.8 },
]

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

function easeOutBack(value: number) {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2)
}

const satin = (THREE: Three, color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.36,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    sheen: 1,
    sheenColor: new THREE.Color(BLUSH),
    sheenRoughness: 0.45,
  })

const goldMat = (THREE: Three) =>
  new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.22 })

const pearlMat = (THREE: Three) =>
  new THREE.MeshPhysicalMaterial({
    color: PEARL,
    roughness: 0.16,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  })

function roundedRect(THREE: Three, w: number, h: number, r: number) {
  const shape = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2

  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y)
  shape.quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + h - r)
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  shape.lineTo(x + r, y + h)
  shape.quadraticCurveTo(x, y + h, x, y + h - r)
  shape.lineTo(x, y + r)
  shape.quadraticCurveTo(x, y, x + r, y)

  return shape
}

type Builder = (THREE: Three) => T.Group

const BUILDERS: Record<SceneKind, Builder> = {
  gown: (THREE) => {
    const group = new THREE.Group()
    const profile = new THREE.SplineCurve(
      [
        [0.88, -1.24], [0.9, -1.2], [0.82, -0.95], [0.55, -0.35],
        [0.3, 0.08], [0.2, 0.3], [0.3, 0.62], [0.34, 0.92],
        [0.11, 1.05], [0.09, 1.22], [0.001, 1.25],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    )
      .getPoints(90)
      .map((point) => new THREE.Vector2(Math.max(0.001, point.x), point.y))

    const material = satin(THREE, ROSE)
    material.side = THREE.DoubleSide
    group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 96), material))

    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.215, 0.028, 16, 80),
      goldMat(THREE),
    )
    belt.rotation.x = Math.PI / 2
    belt.position.y = 0.3
    group.add(belt)

    const hem = new THREE.Mesh(
      new THREE.TorusGeometry(0.89, 0.02, 12, 120),
      goldMat(THREE),
    )
    hem.rotation.x = Math.PI / 2
    hem.position.y = -1.22
    group.add(hem)

    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 20, 20),
      goldMat(THREE),
    )
    knob.position.y = 1.28
    group.add(knob)

    return group
  },

  bag: (THREE) => {
    const wrap = new THREE.Group()
    const group = new THREE.Group()

    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRect(THREE, 1.5, 1.5, 0.16), {
        depth: 0.55,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        bevelSegments: 6,
        curveSegments: 24,
      }),
      satin(THREE, ROSE),
    )
    body.geometry.center()
    group.add(body)

    const handle = new THREE.TorusGeometry(0.42, 0.045, 16, 48, Math.PI)
    for (const z of [0.3, -0.3]) {
      const mesh = new THREE.Mesh(handle, goldMat(THREE))
      mesh.position.set(0, 0.8, z)
      group.add(mesh)
    }

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.2, 0.04),
      goldMat(THREE),
    )
    plate.position.set(0, 0.1, 0.4)
    group.add(plate)

    group.position.y = -0.2
    wrap.add(group)
    return wrap
  },

  heart: (THREE) => {
    const group = new THREE.Group()
    const shape = new THREE.Shape()

    for (let i = 0; i <= 120; i += 1) {
      const t = (i / 120) * Math.PI * 2
      const x = 16 * Math.pow(Math.sin(t), 3)
      const y =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)

      if (i === 0) shape.moveTo(x / 15, y / 15)
      else shape.lineTo(x / 15, y / 15)
    }

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 10,
      curveSegments: 4,
    })
    geometry.center()

    const material = satin(THREE, ROSE)
    material.clearcoat = 1
    material.clearcoatRoughness = 0.1
    group.add(new THREE.Mesh(geometry, material))

    return group
  },

  gift: (THREE) => {
    const wrap = new THREE.Group()
    const group = new THREE.Group()

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.1, 1.5),
      satin(THREE, ROSE),
    )
    box.position.y = -0.35
    group.add(box)

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.32, 1.64),
      satin(THREE, RASPBERRY),
    )
    lid.position.y = 0.36
    group.add(lid)

    const bandA = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.46, 1.68),
      goldMat(THREE),
    )
    const bandB = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 1.46, 0.24),
      goldMat(THREE),
    )
    bandA.position.y = bandB.position.y = -0.19
    group.add(bandA, bandB)

    const loop = new THREE.TorusGeometry(0.26, 0.07, 16, 48)
    for (const side of [-1, 1]) {
      const mesh = new THREE.Mesh(loop, goldMat(THREE))
      mesh.scale.set(1, 1.4, 0.6)
      mesh.position.set(side * 0.24, 0.78, 0)
      mesh.rotation.z = side * -0.9
      group.add(mesh)
    }

    const knot = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      goldMat(THREE),
    )
    knot.position.y = 0.66
    group.add(knot)

    group.position.y = -0.1
    wrap.add(group)
    return wrap
  },

  gem: (THREE) => {
    const group = new THREE.Group()
    const geometry = new THREE.OctahedronGeometry(1, 0)

    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: ROSE,
        metalness: 0.85,
        roughness: 0.12,
        flatShading: true,
      }),
    )
    mesh.scale.set(0.85, 1.15, 0.85)
    group.add(mesh)

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: '#ffe3a8',
        transparent: true,
        opacity: 0.65,
      }),
    )
    edges.scale.copy(mesh.scale)
    group.add(edges)

    return group
  },

  pearls: (THREE) => {
    const group = new THREE.Group()
    const material = pearlMat(THREE)

    for (let i = 0; i < 13; i += 1) {
      const t = (i / 12) * 2 - 1
      const radius = 0.1 + 0.05 * (1 - Math.abs(t))
      const pearl = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 28, 28),
        material,
      )
      pearl.position.set(t * 1.05, -0.45 + 1.1 * t * t, 0)
      group.add(pearl)
    }

    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 24, 24),
      goldMat(THREE),
    )
    drop.scale.y = 1.3
    drop.position.set(0, -0.72, 0)
    group.add(drop)

    group.position.y = 0.12
    return group
  },

  envelope: (THREE) => {
    const group = new THREE.Group()

    group.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.25, 0.12),
        satin(THREE, BLUSH),
      ),
    )

    const flapShape = new THREE.Shape()
    flapShape.moveTo(-0.95, 0.625)
    flapShape.lineTo(0.95, 0.625)
    flapShape.lineTo(0, -0.1)
    flapShape.closePath()

    const flap = new THREE.Mesh(
      new THREE.ExtrudeGeometry(flapShape, { depth: 0.04, bevelEnabled: false }),
      satin(THREE, ROSE),
    )
    flap.position.z = 0.07
    group.add(flap)

    const seal = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 24, 24),
      goldMat(THREE),
    )
    seal.scale.z = 0.5
    seal.position.set(0, -0.08, 0.14)
    group.add(seal)

    return group
  },

  spool: (THREE) => {
    const group = new THREE.Group()

    group.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 1, 48),
        satin(THREE, BLUSH),
      ),
    )
    group.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.64, 0.9, 64),
        satin(THREE, ROSE),
      ),
    )

    for (const y of [0.58, -0.58]) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 0.1, 64),
        goldMat(THREE),
      )
      disc.position.y = y
      group.add(disc)
    }

    return group
  },
}

function makeOrbit(THREE: Three, radius: number) {
  const group = new THREE.Group()
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.012, 12, 160),
    goldMat(THREE),
  )
  group.add(ring)

  const material = pearlMat(THREE)
  const geometry = new THREE.SphereGeometry(0.1, 20, 20)

  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2
    const pearl = new THREE.Mesh(geometry, material)
    pearl.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
    ring.add(pearl)
  }

  group.rotation.x = 1.15
  group.rotation.y = -0.3

  return { group, ring }
}

function start(
  THREE: Three,
  RoomEnvironment: EnvClass,
  canvas: HTMLCanvasElement,
  kind: SceneKind,
  hero: boolean,
  onReady: () => void,
) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = environment.texture

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 0, hero ? 14 : 6.4)

  scene.add(new THREE.AmbientLight('#ffffff', 0.4))
  const key = new THREE.DirectionalLight('#ffffff', 2.3)
  key.position.set(5, 6, 8)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#ff9fbe', 1.5)
  rim.position.set(-6, -3, 4)
  scene.add(rim)

  const anchor = new THREE.Group()
  scene.add(anchor)

  const spin = new THREE.Group()
  anchor.add(spin)

  const object = BUILDERS[kind](THREE)
  object.scale.setScalar(FIT[kind])
  spin.add(object)

  const orbit = makeOrbit(THREE, 1.75)
  anchor.add(orbit.group)

  const gems: { mesh: T.Mesh; spec: (typeof GEMS)[number] }[] = []
  const octahedron = new THREE.OctahedronGeometry(1, 0)

  if (hero) {
    for (const spec of GEMS) {
      const mesh = new THREE.Mesh(
        octahedron,
        new THREE.MeshStandardMaterial({
          color: spec.color,
          metalness: 0.85,
          roughness: 0.14,
          flatShading: true,
        }),
      )
      scene.add(mesh)
      gems.push({ mesh, spec })
    }
  }

  const pearlCount = hero ? (canvas.clientWidth < 700 ? 14 : 26) : 0
  const random = makeRandom(11)
  const pearlData = Array.from({ length: pearlCount }, () => ({
    ru: random(),
    rv: random(),
    z: random() * 6 - 3,
    size: 0.035 + random() * 0.05,
    phase: random() * Math.PI * 2,
    speed: 0.4 + random(),
  }))
  const pearls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 24),
    pearlMat(THREE),
    Math.max(pearlCount, 1),
  )
  pearls.count = pearlCount
  if (hero) scene.add(pearls)
  const dummy = new THREE.Object3D()

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let hw = 1
  let hh = 1
  let baseY = 0
  let narrow = false
  let elapsed = reduced ? 6 : 0
  let last = performance.now()
  let raf = 0
  let running = false
  let visible = true

  const place = (aspect: number) => {
    if (hero) {
      hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
      hw = hh * aspect
      narrow = aspect < 1.25
      anchor.scale.setScalar(hh * (narrow ? 0.4 : 0.5))
      baseY = narrow ? -hh * 0.05 : 0
      anchor.position.set(hw * (narrow ? 0.52 : 0.5), baseY, 0)
      orbit.group.scale.setScalar(narrow ? 0.7 : 1)
    } else {
      anchor.scale.setScalar(Math.min(1, aspect * 0.95))
    }
  }

  const draw = (time: number) => {
    pointer.x += (pointer.tx - pointer.x) * 0.06
    pointer.y += (pointer.ty - pointer.y) * 0.06

    const spread = hero ? 1.1 : 0.4
    camera.position.x = pointer.x * spread
    camera.position.y = pointer.y * spread * 0.65
    camera.lookAt(0, 0, 0)

    const grow = easeOutBack(clamp01(time / 1.1))
    spin.scale.setScalar(Math.max(grow, 0.0001))
    spin.position.y = Math.sin(time * 0.9) * 0.08
    spin.rotation.y = time * 0.5 + pointer.x * 0.6
    spin.rotation.x = pointer.y * 0.25 + Math.sin(time * 0.6) * 0.06

    orbit.ring.rotation.z = time * 0.5
    orbit.group.rotation.z = Math.sin(time * 0.2) * 0.2

    if (hero) {
      anchor.position.y = baseY + Math.min(window.scrollY, 700) * 0.004

      gems.forEach(({ mesh, spec }, index) => {
        const pop = easeOutBack(clamp01((time - 0.4 - index * 0.15) / 1))
        mesh.scale.setScalar(Math.max(spec.size * hh * pop, 0.0001))
        mesh.position.set(
          spec.u * hw + pointer.x * 0.5,
          spec.v * hh + Math.sin(time * 0.8 + index) * hh * 0.05,
          -0.5,
        )
        mesh.rotation.set(time * spec.speed * 0.6, time * spec.speed, 0)
      })

      const pearlGrow = easeOutBack(clamp01((time - 1) / 1.2))
      pearlData.forEach((pearl, index) => {
        const x = (narrow ? pearl.ru * 2 - 1 : 0.15 + pearl.ru * 0.85) * hw
        const y =
          (pearl.rv * 2 - 1) * hh * 0.95 +
          Math.sin(time * pearl.speed + pearl.phase) * hh * 0.06

        dummy.position.set(x + pointer.x * (pearl.z + 3) * 0.12, y, pearl.z)
        dummy.scale.setScalar(Math.max(pearl.size * hh * pearlGrow, 0.0001))
        dummy.updateMatrix()
        pearls.setMatrixAt(index, dummy.matrix)
      })
      pearls.instanceMatrix.needsUpdate = true
    }

    renderer.render(scene, camera)
  }

  const frame = (now: number) => {
    elapsed += Math.min((now - last) / 1000, 0.1)
    last = now
    draw(elapsed)
    raf = requestAnimationFrame(frame)
  }

  const sync = () => {
    const shouldRun = visible && !document.hidden && !reduced

    if (shouldRun && !running) {
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    } else if (!shouldRun && running) {
      running = false
      cancelAnimationFrame(raf)
    }
  }

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width === 0 || height === 0) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 700 ? 1.5 : 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    place(width / height)

    if (!running) draw(elapsed)
  }

  const onMove = (event: PointerEvent) => {
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
    pointer.ty = -((event.clientY / window.innerHeight) * 2 - 1)
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  const resizeObserver = new ResizeObserver(resize)

  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('visibilitychange', sync)
  observer.observe(canvas)
  resizeObserver.observe(canvas)

  resize()
  onReady()
  sync()

  return () => {
    running = false
    cancelAnimationFrame(raf)
    observer.disconnect()
    resizeObserver.disconnect()
    window.removeEventListener('pointermove', onMove)
    document.removeEventListener('visibilitychange', sync)

    scene.traverse((item) => {
      const mesh = item as T.Mesh
      mesh.geometry?.dispose()

      const material = mesh.material
      if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
      else material?.dispose()
    })

    environment.dispose()
    pmrem.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

export function Showcase({ kind, hero = false, className, onReady }: ShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const readyRef = useRef(onReady)

  useEffect(() => {
    readyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false
    let cleanup: (() => void) | undefined

    const boot = async () => {
      try {
        const THREE = await import('three')
        const { RoomEnvironment } = await import(
          'three/addons/environments/RoomEnvironment.js'
        )
        if (cancelled) return

        cleanup = start(THREE, RoomEnvironment, canvas, kind, hero, () =>
          readyRef.current?.(),
        )
      } catch {
        // No WebGL, or the file did not load. The flat decoration stays instead.
      }
    }

    void boot()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [kind, hero])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('block h-full w-full', className)}
    />
  )
}