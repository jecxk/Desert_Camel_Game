import type { MapId } from '../types/game'

export interface MapInfo {
  id: MapId
  name: string
  description: string
  emoji: string
}

export const MAP_OPTIONS: MapInfo[] = [
  {
    id: 'oasis-circle',
    name: 'Vòng Ốc Đảo',
    description: 'Đường đua tròn cổ điển quanh tháp xúc xắc và hồ ốc đảo.',
    emoji: '🌴',
  },
  {
    id: 'canyon-run',
    name: 'Hẻm Núi Đỏ',
    description: 'Đường chữ S len lỏi giữa các vách đá đỏ, đua từ đầu này sang đầu kia.',
    emoji: '⛰️',
  },
  {
    id: 'dune-loop',
    name: 'Vòng Cồn Cát',
    description:
      'Vòng đua bầu dục giữa những cồn cát nhấp nhô. Lạc đà dừng trên đỉnh cồn sẽ trượt xuống dốc thêm 1 ô.',
    emoji: '🐪',
  },
]

export const DEFAULT_MAP_ID: MapId = 'oasis-circle'

export function isMapId(value: unknown): value is MapId {
  return MAP_OPTIONS.some((map) => map.id === value)
}

export function getMapInfo(id: MapId): MapInfo {
  return MAP_OPTIONS.find((map) => map.id === id) ?? MAP_OPTIONS[0]
}

// Dune-loop only: every 4th space is a dune crest. A camel group that ends its
// move on a crest slides one more space downhill in its travel direction.
// Start and finish are never crests, and a placed trap overrides the crest.
export function getCrestSpaceIndexes(mapId: MapId, finishLine: number): number[] {
  if (mapId !== 'dune-loop') {
    return []
  }

  const crests: number[] = []
  for (let index = 4; index < finishLine; index += 4) {
    crests.push(index)
  }
  return crests
}

export function isCrestSpace(mapId: MapId, index: number, finishLine: number): boolean {
  return getCrestSpaceIndexes(mapId, finishLine).includes(index)
}
