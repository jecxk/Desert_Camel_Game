import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { HowToPlayGuide } from './HowToPlayGuide'
import { Modal } from './Modal'
import type { MapId, PlayerId, PlayerSetup } from '../types/game'
import { DEFAULT_MAP_ID, MAP_OPTIONS } from '../game/maps'
import type { MultiplayerRoomSummary, RoomPresenceEntry } from '../game/multiplayer'

interface HomeScreenProps {
  hasSavedGame: boolean
  onContinueSavedGame: () => void
  onStartGame: (players: PlayerSetup[], finishLine: number, mapId: MapId) => void
  multiplayerRoomId: string | null
  multiplayerRoomUrl: string | null
  roomDeviceCount: number
  roomPresence: RoomPresenceEntry[]
  lobbyRooms: MultiplayerRoomSummary[]
  isLobbyLoading: boolean
  lobbyError: string | null
  localPlayerId: PlayerId | null
  isSpectator: boolean
  onCreateMultiplayerRoom: () => void
  onJoinMultiplayerRoom: (roomId: string, asSpectator?: boolean) => void
  onRefreshRoomLobby: () => void
  onCopyMultiplayerLink: () => void
  onSelectLocalPlayer: (playerId: PlayerId | null) => void
  onBecomeSpectator: () => void
}

const trackLengthOptions = [10, 12, 14, 16, 18, 20, 24]

const playerCountOptions = Array.from({ length: 7 }, (_, index) => index + 2)
const defaultBotNames = ['Máy Omar', 'Máy Lina', 'Máy Cát', 'Máy Gió', 'Máy Nắng', 'Máy Mira']

function getSetupPlayerId(index: number): PlayerId {
  return `player-${index + 1}`
}

const playerBadgeColors = [
  'bg-red-500',
  'bg-blue-500',
  'bg-green-500',
  'bg-yellow-400',
  'bg-purple-500',
  'bg-pink-500',
  'bg-cyan-500',
  'bg-orange-500',
]

function formatRoomPhase(room: MultiplayerRoomSummary): string {
  if (!room.created) {
    return 'Đang thiết lập'
  }

  switch (room.phase) {
    case 'playing':
      return room.currentPlayerName ? `Đang chơi - lượt ${room.currentPlayerName}` : 'Đang chơi'
    case 'leg-scoring':
      return 'Đang tính điểm chặng'
    case 'final-scoring':
      return 'Đang tính điểm chung cuộc'
    case 'game-over':
      return 'Đã kết thúc'
    case 'setup':
    default:
      return 'Đang thiết lập'
  }
}

function formatRoomActivity(updatedAt: number): string {
  const elapsedSeconds = Math.max(0, Math.round((Date.now() - updatedAt) / 1000))

  if (elapsedSeconds < 60) {
    return 'vừa xong'
  }

  const elapsedMinutes = Math.round(elapsedSeconds / 60)

  return `${elapsedMinutes} phút trước`
}

export function HomeScreen({
  hasSavedGame,
  onContinueSavedGame,
  onStartGame,
  multiplayerRoomId,
  multiplayerRoomUrl,
  roomDeviceCount,
  roomPresence,
  lobbyRooms,
  isLobbyLoading,
  lobbyError,
  localPlayerId,
  isSpectator,
  onCreateMultiplayerRoom,
  onJoinMultiplayerRoom,
  onRefreshRoomLobby,
  onCopyMultiplayerLink,
  onSelectLocalPlayer,
  onBecomeSpectator,
}: HomeScreenProps) {
  const [playerCount, setPlayerCount] = useState(4)
  const [trackLength, setTrackLength] = useState(16)
  const [mapId, setMapId] = useState<MapId>(DEFAULT_MAP_ID)
  const [playerNames, setPlayerNames] = useState<string[]>(
    Array.from({ length: 8 }, (_, index) => `Người chơi ${index + 1}`),
  )
  const [playerTypes, setPlayerTypes] = useState<Array<'human' | 'ai'>>(
    Array.from({ length: 8 }, () => 'human'),
  )
  const [showHowToPlay, setShowHowToPlay] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)
  const [joinRoomId, setJoinRoomId] = useState('')
  const activePlayers = useMemo(
    () =>
      playerNames.slice(0, playerCount).map((name, index) => ({
        name: name.trim(),
        isAI: playerTypes[index] === 'ai',
      })),
    [playerCount, playerNames, playerTypes],
  )
  const claimedPlayerIds = useMemo(
    () =>
      new Set(
        roomPresence
          .map((entry) => entry.playerId)
          .filter((playerId): playerId is PlayerId => Boolean(playerId)),
      ),
    [roomPresence],
  )
  const activeNames = activePlayers.map((player) => player.name)
  const duplicateNames = activeNames.filter(
    (name, index) =>
      name.length > 0 &&
      activeNames.findIndex((candidate) => candidate.toLowerCase() === name.toLowerCase()) !==
        index,
  )
  const hasEmptyNames = activeNames.some((name) => name.length === 0)
  const hasDuplicateNames = duplicateNames.length > 0
  const selectedSetupPlayerIndex = localPlayerId ? Number(localPlayerId.replace('player-', '')) - 1 : -1
  const hasSelectedRoomSeat =
    !multiplayerRoomId ||
    isSpectator ||
    (Number.isInteger(selectedSetupPlayerIndex) &&
      selectedSetupPlayerIndex >= 0 &&
      selectedSetupPlayerIndex < playerCount &&
      playerTypes[selectedSetupPlayerIndex] === 'human')
  const needsRoomSeat = Boolean(multiplayerRoomId) && !hasSelectedRoomSeat
  const canStart = !hasEmptyNames && !hasDuplicateNames && !needsRoomSeat && !isSpectator

  useEffect(() => {
    if (!multiplayerRoomId || !localPlayerId) {
      return
    }

    const isActiveHuman =
      Number.isInteger(selectedSetupPlayerIndex) &&
      selectedSetupPlayerIndex >= 0 &&
      selectedSetupPlayerIndex < playerCount &&
      playerTypes[selectedSetupPlayerIndex] === 'human'

    if (!isActiveHuman) {
      onSelectLocalPlayer(null)
    }
  }, [
    localPlayerId,
    multiplayerRoomId,
    onSelectLocalPlayer,
    playerCount,
    playerTypes,
    selectedSetupPlayerIndex,
  ])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (canStart) {
      onStartGame(activePlayers, trackLength, mapId)
    }
  }

  function handleJoinRoom(asSpectator = false) {
    onJoinMultiplayerRoom(joinRoomId, asSpectator)
  }

  function updatePlayerName(index: number, value: string) {
    setPlayerNames((names) =>
      names.map((name, nameIndex) => (nameIndex === index ? value : name)),
    )
  }

  function updatePlayerType(index: number, type: 'human' | 'ai') {
    setPlayerTypes((types) => types.map((playerType, typeIndex) => (typeIndex === index ? type : playerType)))

    if (type === 'ai') {
      setPlayerNames((names) =>
        names.map((name, nameIndex) =>
          nameIndex === index ? defaultBotNames[index % defaultBotNames.length] : name,
        ),
      )
    }
  }

  return (
    <main className="desert-sky flex min-h-screen flex-col overflow-hidden text-stone-950 lg:h-screen">
      {/* Animated floating sand particles */}
      <SandParticles />

      <section className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-8 px-5 py-6 lg:min-h-0 lg:grid-cols-[1fr_460px]">
        <div className="rise-in max-w-3xl lg:min-h-0">
          {/* Hero camel visualization — larger with bounce + ground shadow */}
          <div
            className="panel-card mb-5 flex h-32 items-end gap-3 overflow-hidden p-5 pb-0"
            aria-hidden="true"
          >
            <div className="flex w-full items-end gap-3 relative pb-4">
              <HeroCamel className="bg-red-500" height="h-16" delay={0} />
              <HeroCamel className="bg-blue-500" height="h-24" delay={120} />
              <HeroCamel className="bg-green-500" height="h-20" delay={240} />
              <HeroCamel className="bg-yellow-400" height="h-14" delay={360} />
              <HeroCamel className="bg-purple-500" height="h-22" delay={480} />
              {/* Ground / shadow line */}
              <div className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-amber-900/0 via-amber-900/30 to-amber-900/0" />
            </div>
          </div>

          <p className="mono mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--note)] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
            <span className="h-2 w-2 rounded-full bg-[var(--leaf)]" />
            đêm đua chung một màn hình
          </p>

          {/* Title with warm honey → purple gradient */}
          <h1
            className="max-w-3xl text-5xl font-extrabold leading-none tracking-tight sm:text-7xl lg:text-8xl"
            style={{
              background: 'linear-gradient(120deg, #d98e1f 0%, #c75b39 48%, #5b4a8f 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Đua Lạc Đà Sa Mạc
          </h1>

          <p className="mt-4 max-w-2xl text-lg leading-7 text-[var(--ink)]">
            Tung xúc xắc màu, tạo những chồng lạc đà bất ngờ và đặt cược giữa hỗn loạn.
            Người nói hay nhất chưa chắc là người giàu nhất khi cán đích.
          </p>

          {/* Improved feature cards with colored icon backgrounds */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: '2-8 người chơi', icon: '🐪', bg: 'bg-[var(--note-2)]' },
              { label: '15-30 phút', icon: '⏱️', bg: 'bg-[var(--peach-tint)]' },
              { label: 'Chung một màn hình', icon: '📺', bg: 'bg-[var(--purple-tint)]' },
            ].map(({ label, icon, bg }) => (
              <div
                key={label}
                className="lift-card panel-card flex items-center gap-3 p-3.5 text-sm font-extrabold"
              >
                <span
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-[var(--line)] ${bg} text-lg`}
                  aria-hidden="true"
                >
                  {icon}
                </span>
                <span className="leading-tight">{label}</span>
              </div>
            ))}
          </div>

          <button
            className="btn-tonal mt-4 px-5 py-2.5 text-sm"
            style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
            type="button"
            onClick={() => setShowRulesModal(true)}
          >
            Xem cách chơi
          </button>

          {/* Decorative desert horizon line */}
          <div className="my-4 flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-900/25 to-transparent" />
            <span className="text-lg opacity-60">🏜️</span>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-900/25 to-transparent" />
          </div>

          {/* Enhanced quick rules accordion */}
          <section className="panel-card overflow-hidden">
            <button
              className="flex w-full items-center justify-between px-5 py-4 text-left font-extrabold transition hover:bg-[var(--peach-tint)]"
              type="button"
              onClick={() => setShowHowToPlay((isOpen) => !isOpen)}
              aria-expanded={showHowToPlay}
            >
              <span className="flex items-center gap-2">
                <span className="text-lg" aria-hidden="true">📜</span>
                Luật chơi nhanh
              </span>
              <span
                className={`grid h-7 w-7 place-items-center rounded-full bg-[var(--console)] text-[var(--console-ink)] transition-transform duration-300 ${
                  showHowToPlay ? 'rotate-45' : ''
                }`}
                aria-hidden="true"
              >
                +
              </span>
            </button>
            <div
              className="grid transition-all duration-300 ease-in-out"
              style={{
                gridTemplateRows: showHowToPlay ? '1fr' : '0fr',
              }}
            >
              <div className="overflow-hidden">
                <div className="grid gap-3 border-t border-[var(--line)] px-5 py-4 text-sm font-semibold leading-6 text-[var(--ink-soft)]">
                  <p>Luân phiên tung xúc xắc, lấy vé cược chặng hoặc đặt cược chung cuộc bí mật.</p>
                  <p>Khi một lạc đà di chuyển, mọi lạc đà đứng phía trên nó sẽ đi theo.</p>
                  <p>Tính điểm cược chặng sau khi mọi xúc xắc đã dùng. Tính cược chung cuộc khi cuộc đua kết thúc.</p>
                  <button
                    className="btn-tonal justify-self-start px-4 py-2 text-sm"
                    style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                    type="button"
                    onClick={() => setShowRulesModal(true)}
                  >
                    Mở hướng dẫn đầy đủ
                  </button>
                </div>
              </div>
            </div>
          </section>

          <p className="mt-4 text-center text-xs font-semibold text-[var(--ink-soft)]">
            Được tạo với <span className="text-red-500" aria-label="tình yêu">❤️</span> cho những đêm chơi game
          </p>
        </div>

        {/* Premium form panel: header pinned, body scrolls, start button pinned */}
        <form
          className="rise-in panel-card flex flex-col overflow-hidden lg:max-h-full lg:min-h-0"
          onSubmit={handleSubmit}
        >
          {/* Header strip */}
          <div className="border-b border-[var(--line)] bg-[var(--note)] px-5 py-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">Thiết lập ván đua</h2>
                <p className="mt-1 text-sm font-semibold text-[var(--ink-soft)]">
                  Mỗi tên phải khác nhau trước khi cuộc đua bắt đầu.
                </p>
              </div>
              <div className="mono flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--console)] text-sm font-bold text-[var(--console-ink)]">
                {playerCount}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
            <section className="mb-4 mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel-2)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--note)]/60 px-3 py-2.5">
                <p className="flex items-center gap-2 text-sm font-extrabold">
                  <span aria-hidden="true">🌐</span>
                  Phòng chơi online
                </p>
                {multiplayerRoomId ? (
                  <span className="flex items-center gap-2">
                    {roomDeviceCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2 py-1 text-xs font-bold text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        {roomDeviceCount} thiết bị
                      </span>
                    )}
                    <span className="mono rounded-lg bg-[var(--console)] px-2 py-1 text-xs font-bold text-[var(--console-ink)]">
                      {multiplayerRoomId}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[var(--ink-faint)]">Chưa có phòng</span>
                )}
              </div>

              {multiplayerRoomUrl ? (
                <div className="grid gap-2 p-3">
                  <p className="text-xs font-semibold leading-5 text-[var(--ink-soft)]">
                    Gửi liên kết này cho bạn cùng chơi chung một ván.
                  </p>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <input
                      className="mono w-full truncate rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                      value={multiplayerRoomUrl}
                      readOnly
                      onFocus={(event) => event.target.select()}
                      aria-label="Liên kết phòng chơi online"
                    />
                    <button
                      className="btn-tonal px-3 py-2 text-sm"
                      style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                      type="button"
                      onClick={onCopyMultiplayerLink}
                    >
                      📋 Sao chép
                    </button>
                  </div>
                  {roomPresence.length > 0 && (
                    <p className="mono flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-[var(--panel)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-soft)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        {claimedPlayerIds.size} người chơi
                      </span>
                      {isSpectator && <span>👀 Bạn đang xem</span>}
                    </p>
                  )}
                  <button
                    className={`btn-tonal w-full px-3 py-2 text-sm ${
                      isSpectator ? 'text-white' : ''
                    }`}
                    style={{
                      background: isSpectator ? 'var(--leaf)' : 'var(--panel)',
                      color: isSpectator ? '#fff' : 'var(--ink-soft)',
                      border: isSpectator ? 'none' : '1px dashed var(--line-strong)',
                    }}
                    type="button"
                    onClick={onBecomeSpectator}
                    aria-pressed={isSpectator}
                  >
                    {isSpectator ? '👀 Bạn đang là khán giả' : '👀 Tôi chỉ xem'}
                  </button>
                  <button
                    className="btn-tonal w-full px-3 py-2 text-sm"
                    style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                    type="button"
                    onClick={onCreateMultiplayerRoom}
                  >
                    ✨ Tạo phòng mới
                  </button>
                </div>
              ) : (
                <div className="grid gap-2.5 p-3">
                  <button
                    className="btn-tonal w-full px-3 py-2.5 text-sm"
                    style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                    type="button"
                    onClick={onCreateMultiplayerRoom}
                  >
                    ✨ Tạo phòng mới
                  </button>
                  <div className="flex items-center gap-2" aria-hidden="true">
                    <span className="h-px flex-1 bg-[var(--line)]" />
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--ink-faint)]">hoặc vào phòng có sẵn</span>
                    <span className="h-px flex-1 bg-[var(--line)]" />
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <input
                      className="w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--purple)]"
                      value={joinRoomId}
                      onChange={(event) => setJoinRoomId(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          handleJoinRoom()
                        }
                      }}
                      placeholder="Nhập mã phòng"
                      aria-label="Nhập mã phòng online"
                    />
                    <button
                      className="btn-tonal px-4 py-2 text-sm"
                      style={{ background: 'var(--leaf)', color: '#fff', border: 'none' }}
                      type="button"
                      onClick={() => handleJoinRoom()}
                    >
                      Vào phòng
                    </button>
                  </div>
                  <button
                    className="btn-tonal w-full px-3 py-2 text-sm"
                    style={{ background: 'var(--panel)', color: 'var(--ink-soft)', border: '1px dashed var(--line-strong)' }}
                    type="button"
                    onClick={() => handleJoinRoom(true)}
                  >
                    👀 Vào xem
                  </button>
                </div>
              )}

              <div className="border-t border-[var(--line)] bg-[var(--panel)] p-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--ink)]">Sảnh phòng</p>
                    <p className="text-xs font-semibold text-[var(--ink-soft)]">
                      Các phòng đang mở trên máy chủ local này.
                    </p>
                  </div>
                  <button
                    className="btn-tonal px-3 py-1.5 text-xs"
                    style={{ background: 'var(--panel-2)', color: 'var(--ink-soft)', border: '1px solid var(--line)' }}
                    type="button"
                    onClick={onRefreshRoomLobby}
                    disabled={isLobbyLoading}
                  >
                    {isLobbyLoading ? 'Đang tải' : 'Làm mới'}
                  </button>
                </div>

                {lobbyError ? (
                  <p className="rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--note)] px-3 py-2 text-xs font-bold leading-5 text-[var(--ink-soft)]">
                    {lobbyError}
                  </p>
                ) : lobbyRooms.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--note)] px-3 py-2 text-xs font-bold leading-5 text-[var(--ink-soft)]">
                    Chưa có phòng nào. Tạo phòng mới rồi gửi bạn bè vào cùng sảnh này.
                  </p>
                ) : (
                  <div className="grid max-h-64 gap-2 overflow-y-auto pr-1">
                    {lobbyRooms.map((room) => {
                      const isCurrentRoom = room.id === multiplayerRoomId

                      return (
                        <article
                          key={room.id}
                          className={`rounded-xl border p-3 ${
                            isCurrentRoom
                              ? 'border-[var(--leaf)] bg-emerald-500/10'
                              : 'border-[var(--line)] bg-[var(--panel-2)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="mono truncate text-sm font-black text-[var(--ink)]">
                                {room.id}
                              </p>
                              <p className="mt-1 text-xs font-bold leading-5 text-[var(--ink-soft)]">
                                {formatRoomPhase(room)}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-[var(--note)] px-2 py-1 text-[11px] font-black text-[var(--ink-soft)]">
                              {formatRoomActivity(room.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-black text-[var(--ink-soft)]">
                            <span className="rounded-full bg-[var(--note)] px-2 py-1">
                              {room.deviceCount} thiết bị
                            </span>
                            <span className="rounded-full bg-[var(--note)] px-2 py-1">
                              {room.claimedPlayerCount}/{room.humanPlayerCount || room.playerCount || '?'} ghế người
                            </span>
                            <span className="rounded-full bg-[var(--note)] px-2 py-1">
                              {room.spectatorCount} khán giả
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <button
                              className="btn-tonal px-3 py-2 text-xs"
                              style={{ background: 'var(--leaf)', color: '#fff', border: 'none' }}
                              type="button"
                              onClick={() => onJoinMultiplayerRoom(room.id)}
                              disabled={isCurrentRoom && !isSpectator}
                            >
                              {isCurrentRoom && !isSpectator ? 'Đang ở phòng' : 'Vào chơi'}
                            </button>
                            <button
                              className="btn-tonal px-3 py-2 text-xs"
                              style={{ background: 'var(--panel)', color: 'var(--ink-soft)', border: '1px dashed var(--line-strong)' }}
                              type="button"
                              onClick={() => onJoinMultiplayerRoom(room.id, true)}
                              disabled={isCurrentRoom && isSpectator}
                            >
                              {isCurrentRoom && isSpectator ? 'Đang xem' : 'Vào xem'}
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>

            {hasSavedGame && (
              <button
                className="btn-tonal mb-4 w-full px-4 py-3 text-base"
                style={{ background: 'var(--purple-deep)', color: '#fff', border: 'none' }}
                type="button"
                onClick={onContinueSavedGame}
                aria-label="Tiếp tục ván Đua Lạc Đà Sa Mạc đã lưu"
              >
                ↻ Tiếp tục ván đã lưu
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                  Số người chơi
                </label>
                <select
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 text-base font-black outline-none focus:border-[var(--purple)]"
                  value={playerCount}
                  onChange={(event) => setPlayerCount(Number(event.target.value))}
                >
                  {playerCountOptions.map((count) => (
                    <option key={count} value={count}>
                      {count} người
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                  Đường đua
                </label>
                <select
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 text-base font-black outline-none focus:border-[var(--purple)]"
                  value={trackLength}
                  onChange={(event) => setTrackLength(Number(event.target.value))}
                >
                  {trackLengthOptions.map((length) => (
                    <option key={length} value={length}>
                      {length} ô
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="mt-4 block mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              Bản đồ
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Chọn bản đồ">
              {MAP_OPTIONS.map((map) => {
                const isSelected = mapId === map.id
                return (
                  <button
                    key={map.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setMapId(map.id)}
                    className="relative grid justify-items-center gap-1 rounded-xl border-2 p-3 text-center transition-all duration-150"
                    style={{
                      borderColor: isSelected ? 'var(--purple)' : 'var(--line)',
                      background: isSelected ? 'var(--purple-tint)' : 'var(--note)',
                    }}
                  >
                    {isSelected && (
                      <span
                        className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black text-white"
                        style={{ background: 'var(--purple)' }}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    )}
                    <span className="text-2xl leading-none" aria-hidden="true">{map.emoji}</span>
                    <span className="text-xs font-extrabold leading-tight text-[var(--ink)]">{map.name}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-2 min-h-9 text-xs font-semibold leading-snug text-[var(--ink-soft)]">
              {MAP_OPTIONS.find((map) => map.id === mapId)?.description}
            </p>

            {/* Improved player cards with color badges */}
            <div className="mt-5 grid gap-3">
              {Array.from({ length: playerCount }, (_, index) => {
                const name = playerNames[index].trim()
                const isDuplicate =
                  name.length > 0 &&
                  activeNames.findIndex(
                    (candidate) => candidate.toLowerCase() === name.toLowerCase(),
                  ) !== index
                const badgeColor = playerBadgeColors[index % playerBadgeColors.length]
                const playerId = getSetupPlayerId(index)
                const isSelectedLocalPlayer = localPlayerId === playerId
                const isClaimedByOtherDevice = claimedPlayerIds.has(playerId) && !isSelectedLocalPlayer
                const canClaimPlayer = Boolean(multiplayerRoomId) && playerTypes[index] === 'human'

                return (
                  <div key={index} className="note-card grid gap-2 p-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-lg ${badgeColor} text-[11px] font-black text-white shadow-sm`}
                        >
                          {index + 1}
                        </span>
                        Người chơi {index + 1}
                      </span>
                      <div className="flex rounded-lg border border-[var(--line)] bg-[var(--panel-2)] p-0.5 text-xs font-bold">
                        {(['human', 'ai'] as const).map((type) => (
                          <button
                            key={type}
                            className={`rounded-md px-3 py-1.5 capitalize transition-all duration-200 ${
                              playerTypes[index] === type
                                ? 'bg-[var(--console)] text-[var(--console-ink)] shadow-sm'
                                : 'text-[var(--ink-faint)] hover:text-[var(--ink)]'
                            }`}
                            type="button"
                            onClick={() => updatePlayerType(index, type)}
                            aria-pressed={playerTypes[index] === type}
                          >
                            {type === 'ai' ? 'Máy' : 'Người'}
                          </button>
                        ))}
                      </div>
                    </div>
                    {multiplayerRoomId && (
                      <button
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-extrabold transition ${
                          isSelectedLocalPlayer
                            ? 'border-[var(--leaf)] bg-[var(--leaf)] text-white'
                            : isClaimedByOtherDevice
                              ? 'border-[var(--line)] bg-[var(--note-2)] text-[var(--ink-faint)]'
                              : 'border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                        }`}
                        type="button"
                        onClick={() => onSelectLocalPlayer(playerId)}
                        disabled={!canClaimPlayer || isClaimedByOtherDevice}
                        aria-pressed={isSelectedLocalPlayer}
                      >
                        <span>
                          {isSelectedLocalPlayer
                            ? 'Bạn đang ngồi ở vị trí này'
                            : isClaimedByOtherDevice
                              ? 'Đã có thiết bị khác chọn'
                              : playerTypes[index] === 'ai'
                                ? 'Vị trí của máy'
                                : 'Tôi là người chơi này'}
                        </span>
                        <span className="mono text-xs opacity-80">P{index + 1}</span>
                      </button>
                    )}
                    <label className="grid gap-1">
                      <span className="sr-only">Tên người chơi {index + 1}</span>
                      <input
                        className={`rounded-xl border bg-[var(--panel)] px-3 py-3 text-base font-semibold outline-none transition-shadow duration-200 focus:ring-4 focus:ring-[var(--purple)] disabled:bg-[var(--note-2)] disabled:text-[var(--ink-soft)] ${
                          name.length === 0 || isDuplicate
                            ? 'border-[var(--coral-deep)]'
                            : 'border-[var(--line)]'
                        }`}
                        value={playerNames[index]}
                        onChange={(event) => updatePlayerName(index, event.target.value)}
                        maxLength={22}
                        disabled={playerTypes[index] === 'ai'}
                      />
                    </label>
                  </div>
                )
              })}
            </div>

            {(hasEmptyNames || hasDuplicateNames || needsRoomSeat) && (
              <p className="mt-4 rounded-xl border-l-[3px] border-[var(--coral)] bg-[#f6e3dc] px-3 py-2 text-sm font-bold text-[var(--coral-deep)]">
                {hasEmptyNames
                  ? 'Vui lòng nhập tên cho mọi người chơi.'
                  : hasDuplicateNames
                    ? 'Vui lòng đặt tên người chơi không trùng nhau.'
                    : 'Hãy chọn bạn ngồi ở vị trí người chơi nào trước khi bắt đầu.'}
              </p>
            )}
            {isSpectator && (
              <p className="mt-4 rounded-xl border-l-[3px] border-[var(--purple)] bg-[var(--purple-tint)] px-3 py-2 text-sm font-bold text-[var(--ink-soft)]">
                Bạn đang xem với tư cách khán giả. Chọn một vị trí người chơi nếu muốn bắt đầu hoặc điều khiển lượt.
              </p>
            )}

            {/* Improved start button with gradient + emoji + ripple class */}
            <button
              className="btn-ripple btn-tonal mt-6 w-full px-4 py-3.5 text-base text-white"
              style={{
                background: canStart ? 'var(--leaf)' : 'var(--ink-faint)',
                color: '#fff',
                border: 'none',
              }}
              type="submit"
              disabled={!canStart}
              aria-label={hasSavedGame ? 'Bắt đầu ván mới và xác nhận ghi đè ván đã lưu' : 'Bắt đầu ván mới'}
            >
              <span className="flex items-center justify-center gap-2">
                <span aria-hidden="true">🏁</span>
                Bắt đầu ván mới
              </span>
            </button>
          </div>
        </form>
      </section>

      <Modal
        title="Hướng dẫn nhanh"
        eyebrow="Cách chơi"
        isOpen={showRulesModal}
        onClose={() => setShowRulesModal(false)}
      >
        <HowToPlayGuide />
      </Modal>
    </main>
  )
}

/* ─── Sand Particles ─── */

function SandParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      left: `${(i * 37 + 11) % 100}%`,
      size: 2 + (i % 4),
      duration: 6 + (i % 5) * 2,
      delay: (i * 1.3) % 8,
      opacity: 0.15 + (i % 3) * 0.08,
    }))
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="sand-particle absolute rounded-full bg-amber-800"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

/* ─── Hero Camel ─── */

function HeroCamel({ className, height, delay }: { className: string; height: string; delay: number }) {
  return (
    <div
      className={`hero-camel-bounce relative w-24 rounded-t-full ${height} ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="absolute -right-5 top-3 h-10 w-10 rounded-full bg-inherit" />
      <span className="absolute -right-3 top-5 h-2 w-2 rounded-full bg-stone-950" />
      {/* Camel shadow on the ground */}
      <span className="absolute -bottom-2 left-1/2 h-[3px] w-[80%] -translate-x-1/2 rounded-full bg-stone-950/15 blur-[2px]" />
    </div>
  )
}
