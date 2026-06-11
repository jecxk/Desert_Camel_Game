import { useEffect, useRef } from 'react'
import * as THREE from 'three'

function makeFaceTexture(value: number, accent: string): THREE.CanvasTexture {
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
const FACE_VALUES = [1, 1, 2, 2, 3, 3]

function faceNormalFor(value: number): THREE.Vector3 {
  if (value === 1) return new THREE.Vector3(1, 0, 0)
  if (value === 2) return new THREE.Vector3(0, 1, 0)
  return new THREE.Vector3(0, 0, 1)
}

const DIE_HALF = 0.6
const GRAVITY = -16
const PYRAMID_HEIGHT = 2.1
const PYRAMID_RADIUS = 1.7

/**
 * A die that drops from the sky, bounces off a desert pyramid, and settles
 * on the sand showing `value` once `isRolling` turns false.
 */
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

    const width = 280
    const height = 210
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50)
    camera.position.set(0, 3.6, 7.4)
    camera.lookAt(0, 1.2, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xfff4d7, 0.9))
    const sun = new THREE.DirectionalLight(0xffffff, 1.5)
    sun.position.set(4, 8, 5)
    sun.castShadow = true
    scene.add(sun)

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(8, 48),
      new THREE.MeshStandardMaterial({ color: 0xe8c57a, roughness: 1 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    const pyramid = new THREE.Mesh(
      new THREE.ConeGeometry(PYRAMID_RADIUS, PYRAMID_HEIGHT, 4),
      new THREE.MeshStandardMaterial({ color: 0xd6a24e, roughness: 0.7, flatShading: true }),
    )
    pyramid.position.y = PYRAMID_HEIGHT / 2
    pyramid.rotation.y = Math.PI / 4
    pyramid.castShadow = true
    pyramid.receiveShadow = true
    scene.add(pyramid)

    const materials = FACE_VALUES.map(
      (v) =>
        new THREE.MeshStandardMaterial({
          map: makeFaceTexture(v, stateRef.current.accent),
          roughness: 0.55,
        }),
    )
    const die = new THREE.Mesh(new THREE.BoxGeometry(DIE_HALF * 2, DIE_HALF * 2, DIE_HALF * 2), materials)
    die.castShadow = true
    scene.add(die)

    const pos = new THREE.Vector3()
    const vel = new THREE.Vector3()
    const angularVel = new THREE.Vector3()
    let settled = false

    const dropFromSky = () => {
      pos.set((Math.random() - 0.5) * 0.6, 6.5, (Math.random() - 0.5) * 0.6)
      vel.set((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2)
      angularVel.set(Math.random() * 6 + 3, Math.random() * 6 + 3, Math.random() * 4)
      settled = false
    }
    dropFromSky()

    // Quaternion that turns the rolled value's face toward the camera once settled
    const settleQuaternion = () => {
      const toCamera = new THREE.Vector3().subVectors(camera.position, pos).normalize()
      return new THREE.Quaternion().setFromUnitVectors(faceNormalFor(stateRef.current.value), toCamera)
    }

    let frameId = 0
    let last = performance.now()
    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate)
      const dt = Math.min((now - last) / 1000, 0.04)
      last = now

      if (!settled) {
        vel.y += GRAVITY * dt
        pos.addScaledVector(vel, dt)

        // Bounce off the pyramid's sloped surface, kicked away from the center
        const radial = Math.hypot(pos.x, pos.z)
        if (radial < PYRAMID_RADIUS) {
          const surfaceY = PYRAMID_HEIGHT * (1 - radial / PYRAMID_RADIUS)
          if (pos.y - DIE_HALF < surfaceY && vel.y < 0) {
            pos.y = surfaceY + DIE_HALF
            const away = radial > 0.05
              ? new THREE.Vector3(pos.x, 0, pos.z).normalize()
              : new THREE.Vector3(Math.random() - 0.5, 0, Math.random() + 0.4).normalize()
            vel.y = Math.abs(vel.y) * 0.45
            vel.addScaledVector(away, 2.4 + Math.random() * 1.2)
            angularVel.set(Math.random() * 10 + 4, Math.random() * 10 + 4, Math.random() * 6)
          }
        }

        // Ground bounce + friction
        if (pos.y < DIE_HALF) {
          pos.y = DIE_HALF
          vel.y = Math.abs(vel.y) * 0.38
          vel.x *= 0.72
          vel.z *= 0.72
          angularVel.multiplyScalar(0.6)
          if (vel.length() < 0.8) {
            if (stateRef.current.isRolling) {
              dropFromSky() // keep the show going until the result is locked in
            } else {
              settled = true
            }
          }
        }

        // Keep the die in frame
        pos.x = THREE.MathUtils.clamp(pos.x, -3.4, 3.4)
        pos.z = THREE.MathUtils.clamp(pos.z, -1.5, 3.6)

        die.rotation.x += angularVel.x * dt
        die.rotation.y += angularVel.y * dt
        die.rotation.z += angularVel.z * dt
        die.position.copy(pos)
      } else {
        die.quaternion.slerp(settleQuaternion(), 0.14)
      }

      renderer.render(scene, camera)
    }
    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
      die.geometry.dispose()
      ground.geometry.dispose()
      pyramid.geometry.dispose()
      ;(ground.material as THREE.Material).dispose()
      ;(pyramid.material as THREE.Material).dispose()
      for (const material of materials) {
        material.map?.dispose()
        material.dispose()
      }
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={containerRef} className="h-[210px] w-[280px]" aria-hidden="true" />
}
