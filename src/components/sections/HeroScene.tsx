import { useEffect, useRef } from 'react'
import type * as T from 'three'
import { makeRandom } from '@/lib/seeded'
import { cn } from '@/lib/utils'

type Three = typeof import('three')
type EnvClass = typeof import('three/addons/environments/RoomEnvironment.js').RoomEnvironment

interface HeroSceneProps {
  className?: string
  onReady?: () => void
}

interface Spec {
  desk: [number, number]
  mob: [number, number] | null
  z: number
  r: number
  color: string
  metal: number
  rough: number
  speed: number
  phase: number
}

const SPECS: Spec[] = [
  { desk: [0.58, 0.04], mob: [0.7, 0.6], z: 0, r: 0.54, color: '#ad2e56', metal: 0.1, rough: 0.28, speed: 0.32, phase: 0 },
  { desk: [0.87, 0.62], mob: [0.1, 0.88], z: -1.5, r: 0.3, color: '#f2b56b', metal: 0.2, rough: 0.3, speed: -0.5, phase: 1.3 },
  { desk: [0.36, 0.7], mob: null, z: 1.5, r: 0.24, color: '#fff4ec', metal: 0, rough: 0.35, speed: 0.45, phase: 2.1 },
  { desk: [0.9, -0.5], mob: [0.9, -0.1], z: 1, r: 0.36, color: '#6d1d37', metal: 0.15, rough: 0.3, speed: -0.4, phase: 3.4 },
  { desk: [0.45, -0.64], mob: [0.5, -0.8], z: -1, r: 0.28, color: '#d9a441', metal: 0.85, rough: 0.28, speed: 0.55, phase: 4.2 },
  { desk: [0.1, -0.85], mob: [-0.7, -0.88], z: -2, r: 0.22, color: '#f4b6c2', metal: 0.05, rough: 0.3, speed: -0.3, phase: 5.1 },
]

const HOLES: [number, number][] = [
  [0.28, 0.28],
  [-0.28, 0.28],
  [-0.28, -0.28],
  [0.28, -0.28],
]

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

function easeOutBack(value: number) {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2)
}

function start(
  THREE: Three,
  RoomEnvironment: EnvClass,
  canvas: HTMLCanvasElement,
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
  camera.position.set(0, 0, 14)

  scene.add(new THREE.AmbientLight('#ffffff', 0.35))
  const key = new THREE.DirectionalLight('#ffffff', 2.2)
  key.position.set(5, 6, 8)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#ff9fbe', 1.6)
  rim.position.set(-6, -3, 4)
  scene.add(rim)

  const root = new THREE.Group()
  scene.add(root)

  // A garment button: a disc with four holes and a raised rim on both sides.
  const shape = new THREE.Shape()
  shape.absarc(0, 0, 1, 0, Math.PI * 2, false)
  for (const [x, y] of HOLES) {
    const hole = new THREE.Path()
    hole.absarc(x, y, 0.11, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }

  const discGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 6,
    curveSegments: 72,
  })
  discGeometry.center()
  const rimGeometry = new THREE.TorusGeometry(0.8, 0.065, 24, 120)

  const items = SPECS.map((spec) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: spec.color,
      roughness: spec.rough,
      metalness: spec.metal,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    })

    const group = new THREE.Group()
    group.add(new THREE.Mesh(discGeometry, material))

    const front = new THREE.Mesh(rimGeometry, material)
    front.position.z = 0.17
    group.add(front)

    const back = new THREE.Mesh(rimGeometry, material)
    back.position.z = -0.17
    group.add(back)

    root.add(group)
    return { group, spec, base: new THREE.Vector3(), scale: 1 }
  })

  // A loop of golden thread around the buttons.
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1, 0.018, 320, 10, 2, 3),
    new THREE.MeshStandardMaterial({
      color: '#d9a441',
      metalness: 0.9,
      roughness: 0.28,
    }),
  )
  root.add(knot)

  // Pearls floating at different depths.
  const pearlCount = canvas.clientWidth < 700 ? 22 : 40
  const random = makeRandom(11)
  const pearlData = Array.from({ length: pearlCount }, () => ({
    ru: random(),
    rv: random(),
    z: random() * 6 - 3,
    size: 0.035 + random() * 0.06,
    phase: random() * Math.PI * 2,
    speed: 0.4 + random(),
  }))
  const pearls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 24),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1,
    }),
    pearlCount,
  )
  root.add(pearls)
  const dummy = new THREE.Object3D()

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let hw = 1
  let hh = 1
  let narrow = false
  let elapsed = reduced ? 6 : 0
  let last = performance.now()
  let raf = 0
  let running = false
  let visible = true

  const place = (aspect: number) => {
    hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
    hw = hh * aspect
    narrow = aspect < 1.25
    const unit = hh * (narrow ? 0.78 : 1)

    for (const item of items) {
      const pos = narrow ? item.spec.mob : item.spec.desk
      item.group.visible = pos !== null
      if (!pos) continue
      item.base.set(pos[0] * hw, pos[1] * hh, item.spec.z)
      item.scale = item.spec.r * unit
    }

    knot.scale.setScalar(unit * 0.6)
    knot.position.set(hw * (narrow ? 0.55 : 0.6), 0, -1.2)
  }

  const draw = (time: number) => {
    pointer.x += (pointer.tx - pointer.x) * 0.06
    pointer.y += (pointer.ty - pointer.y) * 0.06

    camera.position.x = pointer.x * 1.1
    camera.position.y = pointer.y * 0.7
    camera.lookAt(0, 0, 0)
    root.position.y = Math.min(window.scrollY, 700) * 0.004

    items.forEach((item, index) => {
      if (!item.group.visible) return
      const { spec } = item
      const grow = easeOutBack(clamp01((time - index * 0.14) / 1.1))
      const depth = spec.z + 3

      item.group.scale.setScalar(Math.max(item.scale * grow, 0.0001))
      item.group.position.set(
        item.base.x + pointer.x * depth * 0.18,
        item.base.y +
          Math.sin(time * 0.8 + spec.phase) * hh * 0.05 +
          pointer.y * depth * 0.1,
        item.base.z,
      )
      item.group.rotation.set(
        0.35 + Math.sin(time * 0.5 + spec.phase) * 0.3 + pointer.y * 0.35,
        time * spec.speed + pointer.x * 0.5,
        Math.sin(time * 0.3 + spec.phase) * 0.18,
      )
    })

    knot.rotation.set(time * 0.12, time * 0.18, 0)

    const pearlGrow = easeOutBack(clamp01((time - 1) / 1.2))
    pearlData.forEach((pearl, index) => {
      const x = (narrow ? pearl.ru * 2 - 1 : 0.22 + pearl.ru * 0.78) * hw
      const y =
        (pearl.rv * 2 - 1) * hh * 0.95 +
        Math.sin(time * pearl.speed + pearl.phase) * hh * 0.06

      dummy.position.set(x + pointer.x * (pearl.z + 3) * 0.12, y, pearl.z)
      dummy.scale.setScalar(Math.max(pearl.size * hh * pearlGrow, 0.0001))
      dummy.updateMatrix()
      pearls.setMatrixAt(index, dummy.matrix)
    })
    pearls.instanceMatrix.needsUpdate = true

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

    scene.traverse((object) => {
      const mesh = object as T.Mesh
      if (!mesh.isMesh) return

      mesh.geometry.dispose()
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      materials.forEach((material) => material.dispose())
    })

    environment.dispose()
    pmrem.dispose()
    renderer.dispose()
  }
}

export function HeroScene({ className, onReady }: HeroSceneProps) {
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

        cleanup = start(THREE, RoomEnvironment, canvas, () =>
          readyRef.current?.(),
        )
      } catch {
        // No WebGL or the file did not load: the flat circles stay instead.
      }
    }

    void boot()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('block h-full w-full', className)}
    />
  )
}