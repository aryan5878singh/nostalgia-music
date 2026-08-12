"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { PLAYLISTS, type Track } from "../lib/playlists";

const playlistNames = Object.keys(PLAYLISTS);
const DEFAULT_PLAYLIST = playlistNames[0] ?? "Cassette Evenings";

type ViewportMode = "desktop" | "mobile";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function Icon({ name }: { name: "prev" | "next" | "play" | "pause" }) {
  if (name === "prev") return <span aria-hidden="true" className="text-base leading-none">⏮</span>;
  if (name === "next") return <span aria-hidden="true" className="text-base leading-none">⏭</span>;
  if (name === "pause") return <span aria-hidden="true" className="text-lg leading-none">Ⅱ</span>;
  return <span aria-hidden="true" className="ml-0.5 text-lg leading-none">▶</span>;
}

function YouTubeArtwork({ containerId }: { containerId: string }) {
  return (
    <div className="youtube-artwork relative h-[200px] w-[200px] shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-black/50 shadow-2xl">
      <div id={containerId} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/10" />
    </div>
  );
}

function SeekBar({ progress, onSeek }: { progress: number; onSeek: (value: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  const seekFromPointer = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const value = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    onSeek(value);
  }, [onSeek]);

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      tabIndex={0}
      className="seek-wrap relative h-6 w-full touch-none cursor-pointer"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        seekFromPointer(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event);
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const delta = event.key === "ArrowRight" ? 0.02 : -0.02;
        onSeek(Math.min(1, Math.max(0, progress + delta)));
      }}
    >
      <div className="seek-track absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full">
        <div className="seek-fill h-full rounded-full" style={{ width: `${progress * 100}%` }} />
      </div>
      <span className="seek-knob absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]" style={{ left: `${progress * 100}%` }} />
    </div>
  );
}

function Transport({ playing, onPrevious, onToggle, onNext }: { playing: boolean; onPrevious: () => void; onToggle: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center justify-center gap-1">
      <button aria-label="Previous track" onClick={onPrevious} className="grid h-11 w-11 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"><Icon name="prev" /></button>
      <button aria-label={playing ? "Pause" : "Play"} onClick={onToggle} className="grid h-[52px] w-[52px] place-items-center rounded-full bg-gradient-to-b from-[var(--accent-strong)] to-[var(--accent)] text-[#26170c] ring-1 ring-white/25 drop-shadow-[0_8px_18px_rgba(230,160,77,0.42)] transition hover:brightness-110 active:scale-95"><Icon name={playing ? "pause" : "play"} /></button>
      <button aria-label="Next track" onClick={onNext} className="grid h-11 w-11 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"><Icon name="next" /></button>
    </div>
  );
}

function EmptyPlayer({ playlist }: { playlist: string }) {
  return (
    <div className="glass-pill w-full rounded-[26px] p-4 text-center text-white/75">
      <div className="text-sm font-semibold text-white">{playlist}</div>
      <p className="mt-1 text-xs">Add a permitted YouTube video to this playlist in <code className="text-white/90">lib/playlists.ts</code>.</p>
    </div>
  );
}

function PlaylistSwitcher({ active, onChange }: { active: string; onChange: (name: string) => void }) {
  return (
    <div className="flex max-w-full items-center gap-1 overflow-x-auto px-1 pb-1">
      {playlistNames.map((name) => (
        <button key={name} onClick={() => onChange(name)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] tracking-[0.08em] backdrop-blur-md transition ${active === name ? "border-white/25 bg-white/15 text-white" : "border-white/10 bg-black/15 text-white/55 hover:text-white/85"}`}>
          {name}
        </button>
      ))}
    </div>
  );
}

export default function MusicPlayer() {
  const [playlistName, setPlaylistName] = useState(DEFAULT_PLAYLIST);
  const tracks = PLAYLISTS[playlistName] ?? [];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [viewportMode, setViewportMode] = useState<ViewportMode>("desktop");

  const playerRef = useRef<YT.Player | null>(null);
  const playerModeRef = useRef<ViewportMode | null>(null);
  const hostIds = useMemo(() => ({ desktop: `youtube-desktop-${Math.random().toString(36).slice(2)}`, mobile: `youtube-mobile-${Math.random().toString(36).slice(2)}` }), []);
  const intervalRef = useRef<number | null>(null);
  const indexRef = useRef(index);
  const tracksRef = useRef(tracks);

  indexRef.current = index;
  tracksRef.current = tracks;

  const stopTicker = useCallback(() => {
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    intervalRef.current = null;
  }, []);

  const startTicker = useCallback(() => {
    stopTicker();
    intervalRef.current = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      const nextElapsed = player.getCurrentTime();
      const nextDuration = player.getDuration();
      if (Number.isFinite(nextElapsed)) setElapsed(nextElapsed);
      if (Number.isFinite(nextDuration) && nextDuration > 0) setDuration(nextDuration);
    }, 400);
  }, [stopTicker]);

  const loadCurrentTrack = useCallback((autoplay = false) => {
    const player = playerRef.current;
    const current = tracksRef.current[indexRef.current];
    if (!player || !current) return;
    setElapsed(0);
    setDuration(current.duration);
    player.loadVideoById(current.videoId);
    if (!autoplay) player.pauseVideo();
  }, []);

  const advance = useCallback((offset: number) => {
    const list = tracksRef.current;
    if (!list.length) return;
    const next = (indexRef.current + offset + list.length) % list.length;
    setIndex(next);
    setElapsed(0);
    setDuration(list[next]?.duration ?? 0);
    const player = playerRef.current;
    if (player && list[next]) player.loadVideoById(list[next].videoId);
  }, []);

  const createPlayer = useCallback(() => {
    if (!window.YT?.Player || playerRef.current || !tracksRef.current.length) return;
    const current = tracksRef.current[indexRef.current];
    const containerId = hostIds[viewportMode];

    playerRef.current = new window.YT.Player(containerId, {
      width: 200,
      height: 200,
      videoId: current.videoId,
      playerVars: { playsinline: 1, controls: 1, rel: 0, enablejsapi: 1 },
      events: {
        onReady: (event) => setDuration(event.target.getDuration() || current.duration),
        onStateChange: (event) => {
          const state = window.YT?.PlayerState;
          if (!state) return;
          if (event.data === state.PLAYING) {
            setPlaying(true);
            startTicker();
          } else if (event.data === state.PAUSED) {
            setPlaying(false);
            stopTicker();
          } else if (event.data === state.ENDED) {
            setPlaying(false);
            stopTicker();
            advance(1);
          }
        },
        onError: (event) => {
          const failed = tracksRef.current[indexRef.current];
          track("youtube_player_error", { code: String(event.data), videoId: failed?.videoId ?? "unknown" });
          advance(1);
        },
      },
    });
    playerModeRef.current = viewportMode;
  }, [advance, hostIds, startTicker, stopTicker, viewportMode]);

  const destroyPlayer = useCallback(() => {
    stopTicker();
    playerRef.current?.destroy();
    playerRef.current = null;
    playerModeRef.current = null;
  }, [stopTicker]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const update = () => setViewportMode(media.matches ? "desktop" : "mobile");
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!tracks.length) return;
    let cancelled = false;

    const ensureApi = () => {
      if (cancelled) return;
      if (window.YT?.Player) {
        createPlayer();
        return;
      }
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        if (!cancelled) createPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.body.appendChild(script);
      }
    };

    ensureApi();
    return () => { cancelled = true; };
  }, [createPlayer, tracks.length]);

  useEffect(() => {
    if (!tracks.length || !window.YT?.Player) return;
    if (playerModeRef.current !== viewportMode) {
      destroyPlayer();
      requestAnimationFrame(createPlayer);
    }
  }, [createPlayer, destroyPlayer, tracks.length, viewportMode]);

  useEffect(() => {
    return () => destroyPlayer();
  }, [destroyPlayer]);

  const switchPlaylist = (name: string) => {
    const next = PLAYLISTS[name] ?? [];
    stopTicker();
    setPlaylistName(name);
    setIndex(0);
    setElapsed(0);
    setDuration(next[0]?.duration ?? 0);
    setPlaying(false);
    if (next[0] && playerRef.current) {
      playerRef.current.loadVideoById(next[0].videoId);
      playerRef.current.pauseVideo();
    }
  };

  const toggle = () => {
    if (!playerRef.current) return;
    if (playing) playerRef.current.pauseVideo();
    else playerRef.current.playVideo();
  };

  const seek = (value: number) => {
    if (!playerRef.current || duration <= 0) return;
    const seconds = duration * value;
    playerRef.current.seekTo(seconds, true);
    setElapsed(seconds);
  };

  const current = tracks[index];
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex w-full max-w-xl flex-col gap-2 px-0 sm:px-4">
      <PlaylistSwitcher active={playlistName} onChange={switchPlaylist} />
      {!current ? <EmptyPlayer playlist={playlistName} /> : <>
        <div className="hidden sm:flex sm:items-center sm:gap-4 glass-pill rounded-full p-3 pr-5">
          <YouTubeArtwork containerId={hostIds.desktop} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold text-white">{current.title}</div>
            <div className="truncate text-[12.5px] text-white/70">{current.artist}</div>
            <div className="mt-2 flex items-center gap-2">
              <SeekBar progress={progress} onSeek={seek} />
              <div className="shrink-0 font-mono text-[10.5px] tabular-nums text-white/55">{formatTime(elapsed)} / {formatTime(duration)}</div>
            </div>
          </div>
          <Transport playing={playing} onPrevious={() => advance(-1)} onToggle={toggle} onNext={() => advance(1)} />
        </div>

        <div className="sm:hidden glass-pill rounded-[26px] p-3">
          <div className="flex items-center gap-3">
            <YouTubeArtwork containerId={hostIds.mobile} />
            <div className="min-w-0 flex-1 self-start pt-1">
              <div className="truncate text-[15px] font-semibold text-white">{current.title}</div>
              <div className="mt-1 truncate text-[12.5px] text-white/70">{current.artist}</div>
            </div>
          </div>
          <div className="mt-2"><SeekBar progress={progress} onSeek={seek} /></div>
          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="font-mono text-[10.5px] tabular-nums text-white/55">{formatTime(elapsed)} / {formatTime(duration)}</div>
            <Transport playing={playing} onPrevious={() => advance(-1)} onToggle={toggle} onNext={() => advance(1)} />
            <div />
          </div>
        </div>
      </>}
    </div>
  );
}
