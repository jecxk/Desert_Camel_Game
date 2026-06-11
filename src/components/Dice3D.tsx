import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export function makeFaceTexture(value: number, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fdf6e3'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = accent
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, 236, 236)
  ctx.fillStyle = '#3a302c'
  const pip = (x: number, y: number) => {
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.fill()
  }
  if (value === 1) {
    pip(128, 128)
  } else if (value === 2) {
    pip(80, 80)
    pip(176, 176)
  } else {
    pip(64, 64)
    pip(128, 128)
    pip(192, 192)
  }
  return new THREE.CanvasTexture(canvas)
}

// BoxGeometry face order: +x,-x,+y,-y,+z,-z → values 1,1,2,2,3,3
export const FACE_VALUES = [1, 1, 2, 2, 3, 3]

function targetQuaternionFor(value: number): THREE.Quaternion {
  const euler =
    value === 1
      ? new THREE.Euler(0, -Math.PI / 2, 0) // bring +x to +z
      : value === 2
        ? new THREE.Euler(Math.PI / 2, 0, 0) // bring +y to +z
        : new THREE.Euler(0, 0, 0)
  return new THREE.Quaternion().setFromEuler(euler)
}

/** A tumbling 3D die that settles on `value` when `isRolling` turns false. */
export function Dice3D({
  value,
  isRolling,
  accent,
}: {
  value: number
  isRolling: boolean
  accent: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ value, isRolling, accent })
  stateRef.current = { value, isRolling, accent }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const size = 150
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20)
    camera.position.set(0, 0, 5)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(size, size)
    container.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xffffff, 0.9))
    const light = new THREE.DirectionalLight(0xffffff, 1.4)
    light.position.set(3, 4, 5)
    scene.add(light)

    const materials = FACE_VALUES.map(
      (v) =>
        new THREE.MeshStandardMaterial({
          map: makeFaceTexture(v, stateRef.current.accent),
          roughness: 0.55,
        }),
    )
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), materials)
    scene.add(cube)

    const spin = new THREE.Vector3(2.6, 3.4, 1.9)
    let frameId = 0
    let last = performance.now()
    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (stateRef.current.isRolling) {
        cube.rotation.x += spin.x * dt
        cube.rotation.y += spin.y * dt
        cube.rotation.z += spin.z * dt
      } else {
        cube.quaternion.slerp(targetQuaternionFor(stateRef.current.value), 0.12)
      }
      renderer.render(scene, camera)
    }
    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
      cube.geometry.dispose()
      for (const material of materials) {
        material.map?.dispose()
        material.dispose()
      }
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={containerRef} className="h-[150px] w-[150px]" aria-hidden="true" />
}
