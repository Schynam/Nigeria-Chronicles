import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioTake } from '../types/studio';
import { formatBytes, formatTimecode, triggerWavDownload } from '../utils/audio';

interface WaveformPlayerProps {
  take: AudioTake | null;
  isGenerating: boolean;
  isStreaming: boolean;
  streamStatusText: string;
  liveLevels: number[];
  autoPlaySignal: number;
  volume: number;
  onVolumeChange: (vol: number) => void;
  onStopStream: () => void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  take,
  isGenerating,
  isStreaming,
  streamStatusText,
  liveLevels,
  autoPlaySignal,
  volume,
  onVolumeChange,
  onStopStream,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isLooping, setIsLooping] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(800);

  // Track container width for crisp HiDPI canvas drawing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setCanvasWidth(Math.floor(rect.width));
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Bind current AudioTake WAV Blob to <audio>
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (!take) {
      audio.removeAttribute('src');
      audio.load();
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    const url = URL.createObjectURL(take.wavBlob);
    objectUrlRef.current = url;
    audio.src = url;
    audio.playbackRate = playbackRate;
    audio.loop = isLooping;
    audio.volume = isMuted ? 0 : volume;
    setCurrentTime(0);
    setDuration(take.durationSec);
    setIsPlaying(false);

    return () => {
      if (objectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        objectUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [take?.id]);

  // Trigger autoplay when a fresh unary take completes
  useEffect(() => {
    if (autoPlaySignal === 0 || !take || isStreaming) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [autoPlaySignal, take, isStreaming]);

  // Sync volume, mute, speed, and loop
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = isLooping;
  }, [isLooping]);

  // Smooth animation loop while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const audio = audioRef.current;
      if (audio && !isDragging) {
        setCurrentTime(audio.currentTime);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isDragging]);

  // Draw waveform or live stream meter on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const height = 84;
    canvas.width = canvasWidth * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvasWidth, height);

    const midY = height / 2;

    // Subtle center baseline rule
    ctx.strokeStyle = '#E5E8EC';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(canvasWidth, midY);
    ctx.stroke();

    if (isStreaming) {
      const bars = liveLevels.length > 0 ? liveLevels : Array.from({ length: 64 }, () => 0.08);
      const gap = 3;
      const barWidth = Math.max(2, (canvasWidth - gap * (bars.length - 1)) / bars.length);
      for (let i = 0; i < bars.length; i += 1) {
        const amp = Math.max(0.06, Math.min(1, bars[i]));
        const barH = Math.max(4, amp * (height - 14));
        const x = i * (barWidth + gap);
        ctx.fillStyle = '#E54826';
        ctx.beginPath();
        ctx.roundRect(x, midY - barH / 2, barWidth, barH, 1.5);
        ctx.fill();
      }
      return;
    }

    if (!take || take.peaks.length === 0) {
      // Quiet studio calibration ticks in empty state
      const tickCount = Math.min(96, Math.max(36, Math.floor(canvasWidth / 10)));
      const gap = (canvasWidth - tickCount * 2) / Math.max(1, tickCount - 1);
      ctx.fillStyle = '#DCE0E6';
      for (let i = 0; i < tickCount; i += 1) {
        const x = i * (2 + gap);
        const h = i % 8 === 0 ? 12 : 4;
        ctx.fillRect(x, midY - h / 2, 2, h);
      }
      return;
    }

    const peaks = take.peaks;
    const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
    const gap = 2;
    const barWidth = Math.max(2, (canvasWidth - gap * (peaks.length - 1)) / peaks.length);
    const playheadX = progress * canvasWidth;

    for (let i = 0; i < peaks.length; i += 1) {
      const amp = peaks[i];
      const barH = Math.max(4, amp * (height - 14));
      const x = i * (barWidth + gap);
      const isPlayed = x + barWidth / 2 <= playheadX;
      ctx.fillStyle = isPlayed ? '#E54826' : '#BFC6D0';
      ctx.beginPath();
      ctx.roundRect(x, midY - barH / 2, barWidth, barH, 1.25);
      ctx.fill();
    }

    // Crisp vertical playhead cursor
    if (duration > 0) {
      ctx.fillStyle = '#111315';
      ctx.fillRect(Math.max(0, Math.min(canvasWidth - 2, playheadX - 1)), 4, 2, height - 8);
    }
  }, [canvasWidth, take, currentTime, duration, isStreaming, liveLevels]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !take || isStreaming) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio || !take) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    if (!isPlaying) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const seekFromPointer = (clientX: number) => {
    if (!containerRef.current || !audioRef.current || !take || duration <= 0 || isStreaming) return;
    const rect = containerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nextTime = ratio * duration;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!take || isStreaming) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    seekFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    seekFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(false);
  };

  const handleDownload = () => {
    if (!take) return;
    const slug = take.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);
    triggerWavDownload(take.wavBlob, `${slug || 'sonora-take'}.wav`);
  };

  return (
    <section
      aria-label="Audio playback deck"
      className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden"
    >
      <audio
        ref={audioRef}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onEnded={() => {
          if (!isLooping) setIsPlaying(false);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Top metadata bar */}
      <div className="px-6 py-3.5 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          {isStreaming ? (
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#111315]">
              <span className="w-2 h-2 rounded-full bg-[#E54826] animate-pulse shrink-0" aria-hidden="true" />
              <span className="truncate">{streamStatusText || 'Streaming 24 kHz live audio…'}</span>
            </div>
          ) : isGenerating ? (
            <div className="text-sm font-medium text-[#111315]">
              Rendering studio WAV audio…
            </div>
          ) : take ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm">
              <span className="font-display font-semibold text-[#111315] truncate max-w-[280px]">
                {take.title}
              </span>
              <span className="text-[#9AA3AF]" aria-hidden="true">·</span>
              <span className="text-xs text-[#5B6470]">{take.voiceSummary}</span>
              <span className="text-[#9AA3AF]" aria-hidden="true">·</span>
              <span className="text-xs text-[#5B6470]">
                {take.model === 'gemini-3.8-flash-tts' ? 'Expressive' : 'Standard'}
              </span>
              <span className="text-[#9AA3AF]" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-[#5B6470] tabular-nums">
                {(take.sampleRate / 1000).toFixed(0)} kHz WAV
              </span>
              <span className="text-[#9AA3AF]" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-[#5B6470] tabular-nums">
                {formatBytes(take.byteLength)}
              </span>
            </div>
          ) : (
            <div className="text-sm text-[#5B6470]">
              Ready for synthesis — generate speech to inspect waveform and export WAV
            </div>
          )}
        </div>

        <div className="font-mono text-xs text-[#111315] tabular-nums whitespace-nowrap shrink-0">
          {isStreaming ? (
            <span className="text-[#E54826] font-medium">LIVE PCM · 24 kHz</span>
          ) : (
            <>
              <span>{formatTimecode(currentTime)}</span>
              <span className="text-[#9AA3AF] mx-1.5">/</span>
              <span className="text-[#5B6470]">{formatTimecode(duration)}</span>
            </>
          )}
        </div>
      </div>

      {/* Interactive waveform viewport */}
      <div className="px-6 py-4 bg-[#FAFBFB]">
        <div
          ref={containerRef}
          role="slider"
          aria-label="Audio timeline scrubber"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration * 10) / 10}
          aria-valuenow={Math.round(currentTime * 10) / 10}
          tabIndex={take && !isStreaming ? 0 : -1}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onKeyDown={(e) => {
            if (!audioRef.current || !take || isStreaming) return;
            if (e.key === 'ArrowRight') {
              const next = Math.min(duration, currentTime + 2);
              audioRef.current.currentTime = next;
              setCurrentTime(next);
            } else if (e.key === 'ArrowLeft') {
              const next = Math.max(0, currentTime - 2);
              audioRef.current.currentTime = next;
              setCurrentTime(next);
            } else if (e.key === ' ') {
              e.preventDefault();
              togglePlay();
            }
          }}
          className={`w-full h-[84px] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E54826] rounded ${
            take && !isStreaming ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-[84px] block"
          />
        </div>
      </div>

      {/* Transport controls */}
      <div className="px-6 py-3.5 border-t border-[#ECEEF1] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStream}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-medium hover:bg-[#2A2F36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Stream
            </button>
          ) : (
            <button
              type="button"
              onClick={togglePlay}
              disabled={!take || isGenerating}
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-medium hover:bg-[#2A2F36] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleRestart}
            disabled={!take || isStreaming}
            title="Restart from beginning"
            aria-label="Restart from beginning"
            className="p-2 rounded-lg text-[#5B6470] hover:text-[#111315] hover:bg-[#F1F3F5] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsLooping((prev) => !prev)}
            disabled={!take || isStreaming}
            title="Loop playback"
            aria-label="Toggle loop playback"
            aria-pressed={isLooping}
            className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isLooping
                ? 'bg-[#E54826]/10 text-[#E54826]'
                : 'text-[#5B6470] hover:text-[#111315] hover:bg-[#F1F3F5]'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        {/* Speed + Volume + Download */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Speed segmented control */}
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Playback speed">
            {PLAYBACK_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setPlaybackRate(rate)}
                className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  playbackRate === rate
                    ? 'bg-white text-[#111315] font-medium shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded text-[#5B6470] hover:text-[#111315] transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setIsMuted(next === 0);
                onVolumeChange(next);
              }}
              className="w-20 accent-[#111315] cursor-pointer"
            />
          </div>

          {/* Download WAV */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={!take || isStreaming}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8DCE2] bg-white text-[#111315] text-xs font-medium hover:bg-[#F6F7F8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download WAV
          </button>
        </div>
      </div>
    </section>
  );
};
