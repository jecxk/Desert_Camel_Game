import * as THREE from 'three'
import { getCrestSpaceIndexes } from '../game/maps'
import type { MapId } from '../types/game'

// Per-space placement on the 3D board. `yaw` is the facing of a camel
// traveling forward; (nx, nz) is the lateral/outward unit normal used for
// side-by-side offsets and label placement. `y` is the terrain height.
export interface SpaceTransform {
  x: number
  y: number
  z: number
  yaw: number
  nx: number
  nz: number
}

type HeightField = (x: number, z: number) => number

const FLAT: HeightField = () => 0

export interface BoardLayout {
  spaces: SpaceTransform[]
  trackGeometry: THREE.BufferGeometry
  groundGeometry: THREE.BufferGeometry
  trackColor: number
  groundColor: number
  pyramid: { x: number; z: number }
  dieRadius: number
  cameraPosition: [number, number, number]
  center: { x: number; z: number }
  decorate: (scene: THREE.Scene) => void
}

const TRACK_HALF_WIDTH = 1.6

function makeCurve(points: Array<[number, number]>, closed: boolean): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    closed,
    'catmullrom',
    0.5,
  )
}

// Ribbon following the curve, draped over the terrain height field.
function buildTrackRibbon(
  curve: THREE.CatmullRomCurve3,
  heightAt: HeightField = FLAT,
  segments = 240,
): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  for (let s = 0; s <= segments; s += 1) {
    const t = s / segments
    const point = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    const nx = tangent.z
    const nz = -tangent.x
    const outerX = point.x + nx * TRACK_HALF_WIDTH
    const outerZ = point.z + nz * TRACK_HALF_WIDTH
    const innerX = point.x - nx * TRACK_HALF_WIDTH
    const innerZ = point.z - nz * TRACK_HALF_WIDTH
    positions.push(outerX, heightAt(outerX, outerZ), outerZ)
    positions.push(innerX, heightAt(innerX, innerZ), innerZ)
    normals.push(0, 1, 0, 0, 1, 0)
    if (s < segments) {
      const a = s * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  return geometry
}

function spacesAlongCurve(curve: THREE.CatmullRomCurve3, count: number, closed: boolean): SpaceTransform[] {
  const spaces: SpaceTransform[] = []
  for (let i = 0; i < count; i += 1) {
    const t = closed ? i / count : i / Math.max(count - 1, 1)
    const point = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    // A camel mesh faces +x at yaw 0; yaw rotates it to face the tangent.
    const yaw = Math.atan2(-tangent.z, tangent.x)
    spaces.push({ x: point.x, y: 0, z: point.z, yaw, nx: tangent.z, nz: -tangent.x })
  }
  return spaces
}

export function addPalmTree(scene: THREE.Scene, x: number, z: number) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.2, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 }),
  )
  trunk.position.set(x, 1.1, z)
  trunk.castShadow = true
  scene.add(trunk)
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.8 })
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.35), leafMaterial)
    const angle = (i / 5) * Math.PI * 2
    leaf.position.set(x + Math.cos(angle) * 0.6, 2.25, z + Math.sin(angle) * 0.6)
    leaf.rotation.y = -angle
    leaf.rotation.z = 0.35
    leaf.castShadow = true
    scene.add(leaf)
  }
}

export function addCactus(scene: THREE.Scene, x: number, z: number) {
  const material = new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.8 })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.6, 10), material)
  body.position.set(x, 0.8, z)
  body.castShadow = true
  scene.add(body)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), material)
  arm.position.set(x + 0.35, 1.0, z)
  arm.rotation.z = Math.PI / 4
  arm.castShadow = true
  scene.add(arm)
}

function addWater(scene: THREE.Scene, x: number, z: number, radius: number) {
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.2 }),
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(x, 0.03, z)
  scene.add(pool)
}

// Flat-topped red rock mesa, built from two stacked tapered cylinders.
function addMesa(scene: THREE.Scene, x: number, z: number, scale: number, seed: number) {
  const rockMaterial = new THREE.MeshStandardMaterial({ color: 0xb5552d, roughness: 0.95, flatShading: true })
  const capMaterial = new THREE.MeshStandardMaterial({ color: 0xc96a3b, roughness: 0.95, flatShading: true })
  const baseHeight = 2.4 * scale
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4 * scale, 2.2 * scale, baseHeight, 7),
    rockMaterial,
  )
  base.position.set(x, baseHeight / 2, z)
  base.rotation.y = seed
  base.castShadow = true
  scene.add(base)
  const capHeight = 0.9 * scale
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1 * scale, 1.5 * scale, capHeight, 7),
    capMaterial,
  )
  cap.position.set(x, baseHeight + capHeight / 2 - 0.05, z)
  cap.rotation.y = seed + 0.4
  cap.castShadow = true
  scene.add(cap)
}

// Soft dune: a squashed, half-buried sphere.
function addDune(scene: THREE.Scene, x: number, z: number, scale: number, seed: number) {
  const dune = new THREE.Mesh(
    new THREE.SphereGeometry(2.4 * scale, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2b96b, roughness: 1 }),
  )
  dune.scale.y = 0.32
  dune.position.set(x, 0, z)
  dune.rotation.y = seed
  dune.receiveShadow = true
  scene.add(dune)
}

// Radial-grid disc draped over the height field, replacing the old flat
// CircleGeometry (a single triangle fan cannot show terrain undulation).
function buildGroundDisc(
  centerX: number,
  centerZ: number,
  radius: number,
  heightAt: HeightField = FLAT,
  rings = 40,
  segments = 72,
): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  const sampleNormal = (x: number, z: number) => {
    const delta = 0.4
    const dhdx = (heightAt(x + delta, z) - heightAt(x - delta, z)) / (2 * delta)
    const dhdz = (heightAt(x, z + delta) - heightAt(x, z - delta)) / (2 * delta)
    const normal = new THREE.Vector3(-dhdx, 1, -dhdz).normalize()
    return normal
  }
  for (let r = 0; r <= rings; r += 1) {
    for (let s = 0; s <= segments; s += 1) {
      const angle = (s / segments) * Math.PI * 2
      const distance = (r / rings) * radius
      const x = centerX + Math.cos(angle) * distance
      const z = centerZ + Math.sin(angle) * distance
      positions.push(x, heightAt(x, z), z)
      const normal = sampleNormal(x, z)
      normals.push(normal.x, normal.y, normal.z)
      if (r < rings && s < segments) {
        const a = r * (segments + 1) + s
        const b = a + segments + 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  return geometry
}

function circlePoints(radiusX: number, radiusZ: number, count: number): Array<[number, number]> {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((-90 + (i / count) * 360) * Math.PI) / 180
    return [Math.cos(angle) * radiusX, Math.sin(angle) * radiusZ] as [number, number]
  })
}

// Serpentine point-to-point course; start bottom-left, finish top-right.
const CANYON_POINTS: Array<[number, number]> = [
  [-13, -9],
  [-6, -11],
  [1, -10],
  [7, -7],
  [9, -1],
  [5, 3],
  [-2, 4],
  [-8, 7],
  [-6, 11],
  [1, 12.5],
  [8, 11],
  [13, 7],
]

export function buildBoardLayout(mapId: MapId, spaceCount: number): BoardLayout {
  if (mapId === 'canyon-run') {
    const curve = makeCurve(CANYON_POINTS, false)
    return {
      spaces: spacesAlongCurve(curve, spaceCount, false),
      trackGeometry: buildTrackRibbon(curve),
      groundGeometry: buildGroundDisc(0, 1, 38),
      trackColor: 0xcf9a55,
      groundColor: 0xdfae6e,
      pyramid: { x: 0, z: -2 },
      dieRadius: 4.2,
      cameraPosition: [0, 16, 21],
      center: { x: 0, z: 1 },
      decorate: (scene) => {
        addMesa(scene, -13, 2, 1.4, 0.7)
        addMesa(scene, -16, -3, 1.1, 2.1)
        addMesa(scene, 14, -6, 1.5, 1.3)
        addMesa(scene, 16, 1, 1.0, 0.2)
        addMesa(scene, -2, -16, 1.6, 2.8)
        addMesa(scene, 6, 17, 1.2, 1.9)
        addMesa(scene, -13, 16, 1.0, 0.9)
        addCactus(scene, -9, -4)
        addCactus(scene, 12, 13)
        addCactus(scene, 2, 8.5)
        addCactus(scene, -16, 9)
        addWater(scene, -3.5, -4.5, 1.2)
        addPalmTree(scene, -4.8, -5.6)
      },
    }
  }

  if (mapId === 'dune-loop') {
    const curve = makeCurve(circlePoints(14, 9, 24), true)
    const spaces = spacesAlongCurve(curve, spaceCount, true)
    // Terrain: a sand bump under each rule-relevant crest space, plus a low
    // background swell. Both fade to flat near the center oasis and pyramid.
    const crestBumps = getCrestSpaceIndexes('dune-loop', spaceCount - 1)
      .map((index) => spaces[index])
      .filter(Boolean)
    const heightAt: HeightField = (x, z) => {
      let height = 0
      for (const bump of crestBumps) {
        const distanceSq = (x - bump.x) ** 2 + (z - bump.z) ** 2
        height += 0.9 * Math.exp(-distanceSq / (2 * 2.6 * 2.6))
      }
      const distanceFromCenter = Math.hypot(x, z)
      const centerFade = Math.min(1, Math.max(0, (distanceFromCenter - 6) / 4))
      height += 0.4 * centerFade * Math.sin(x * 0.22) * Math.cos(z * 0.26)
      return Math.max(0, height)
    }
    for (const space of spaces) {
      space.y = heightAt(space.x, space.z)
    }
    return {
      spaces,
      trackGeometry: buildTrackRibbon(curve, heightAt),
      groundGeometry: buildGroundDisc(0, 0, 42, heightAt),
      trackColor: 0xd9a85c,
      groundColor: 0xeac984,
      pyramid: { x: 0, z: 0 },
      dieRadius: 6.2,
      cameraPosition: [0, 17, 24],
      center: { x: 0, z: 0 },
      decorate: (scene) => {
        addDune(scene, -20, -10, 1.6, 0.4)
        addDune(scene, -24, 2, 2.0, 1.5)
        addDune(scene, 21, -8, 1.8, 2.2)
        addDune(scene, 23, 6, 1.4, 0.9)
        addDune(scene, 0, -17, 2.2, 1.1)
        addDune(scene, -6, 18, 1.7, 2.6)
        addDune(scene, 12, 16, 1.5, 0.2)
        addWater(scene, 5.2, 2.8, 1.8)
        addPalmTree(scene, 6.8, 1.2)
        addPalmTree(scene, 4.0, 4.6)
        addPalmTree(scene, -5.5, -2.8)
        addCactus(scene, -17, 12)
        addCactus(scene, 17, -13)
      },
    }
  }

  // 'oasis-circle' — the classic ring around the dice pyramid.
  const curve = makeCurve(circlePoints(10, 10, 24), true)
  return {
    spaces: spacesAlongCurve(curve, spaceCount, true),
    trackGeometry: buildTrackRibbon(curve),
    groundGeometry: buildGroundDisc(0, 0, 35),
    trackColor: 0xd9a85c,
    groundColor: 0xe8c57a,
    pyramid: { x: 0, z: 0 },
    dieRadius: 7.8,
    cameraPosition: [0, 15, 19],
    center: { x: 0, z: 0 },
    decorate: (scene) => {
      addWater(scene, 4.6, 2.6, 1.6)
      addPalmTree(scene, 5.8, 1.2)
      addPalmTree(scene, 3.6, 4.2)
      addPalmTree(scene, -14.5, -13)
      addCactus(scene, -4.6, 3.4)
      addCactus(scene, 14, 13.5)
      addCactus(scene, -15, 12)
    },
  }
}
