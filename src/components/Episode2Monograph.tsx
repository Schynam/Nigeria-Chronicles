import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileAudio,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Subtitles,
  Volume2,
  X,
} from 'lucide-react';
import {
  EPISODE_2_ACTS,
  EPISODE_2_CLIFFORD_STATS,
  EPISODE_2_COMPARISON,
  EPISODE_2_FIGURES,
  EPISODE_2_META,
  EPISODE_2_PRONUNCIATIONS,
  EPISODE_2_REGIONS,
  Episode2Act,
} from '../data/episode2';
import { NARRATION_PACE_PRESETS, NarrationPace } from '../data/episode3';
import { VOICE_PROFILES } from '../data/presets';
import { extractYouTubeVideoId } from '../data/series';
import { PrebuiltVoice } from '../types/studio';
import { formatBytes, formatTimecode, triggerWavDownload } from '../utils/audio';
import {
  ActTiming,
  buildActCaptions,
  buildYouTubeChaptersTxt,
  buildYouTubeSrt,
  fetchActWavArrayBuffer,
  getDefaultActTimings,
  normalizeWavTo48kHzBlob,
  SynthesizedEpisodeAudio,
  synthesizeEpisodeVoiceover,
  triggerTextDownload,
} from '../utils/episodeVideo';

interface Episode2MonographProps {
  youtubeUrl: string;
  onSaveYoutubeUrl: (url: string) => void;
  onOpenSeriesHub: () => void;
  onOpenEpisode3: () => void;
}

export const Episode2Monograph: React.FC<Episode2MonographProps> = ({
  youtubeUrl,
  onSaveYoutubeUrl,
  onOpenSeriesHub,
  onOpenEpisode3,
}) => {
  const [acts] = useState<Episode2Act[]>(() => EPISODE_2_ACTS.map((a) => ({ ...a })));

  const savedYtId = extractYouTubeVideoId(youtubeUrl);
  const [screeningSource, setScreeningSource] = useState<'interactive' | 'youtube'>(
    savedYtId ? 'youtube' : 'interactive'
  );
  const [ytInput, setYtInput] = useState<string>(youtubeUrl);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytSavedNotice, setYtSavedNotice] = useState<boolean>(false);

  // Voice & pace settings
  const [voiceName, setVoiceName] = useState<PrebuiltVoice>(EPISODE_2_META.defaultVoice);
  const [narrationPace, setNarrationPace] = useState<NarrationPace>(EPISODE_2_META.defaultPace);
  const [direction, setDirection] = useState<string>(EPISODE_2_META.defaultDirection);
  const [showVoiceDrawer, setShowVoiceDrawer] = useState<boolean>(false);

  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // Geography interactive state
  const [frontFilter, setFrontFilter] = useState<'all' | 'urban' | 'southeast' | 'excluded'>('all');
  const [activeRegionId, setActiveRegionId] = useState<string>(EPISODE_2_REGIONS[0].id);

  // Studio Voiceover audio state
  const [studioAudio, setStudioAudio] = useState<SynthesizedEpisodeAudio | null>(null);
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [synthProgress, setSynthProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [copiedChapters, setCopiedChapters] = useState<boolean>(false);

  const mainAudioRef = useRef<HTMLAudioElement | null>(null);
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastFrameTsRef = useRef<number>(0);

  const actTimings: ActTiming[] = useMemo(() => {
    if (studioAudio && studioAudio.actTimings.length === acts.length) {
      return studioAudio.actTimings;
    }
    return getDefaultActTimings(acts);
  }, [studioAudio, acts]);

  const totalDuration = useMemo(() => {
    if (studioAudio) return studioAudio.totalDurationSec;
    return actTimings.reduce((sum, t) => sum + t.durationSec, 0);
  }, [studioAudio, actTimings]);

  const allCaptions = useMemo(() => {
    return acts.flatMap((act, idx) =>
      buildActCaptions(
        act.displayText,
        actTimings[idx].speechStartSec ?? actTimings[idx].startSec,
        actTimings[idx].speechDurationSec ?? actTimings[idx].durationSec
      )
    );
  }, [acts, actTimings]);

  const activeActIndex = useMemo(() => {
    for (let i = 0; i < actTimings.length; i += 1) {
      if (currentTime < actTimings[i].startSec + actTimings[i].durationSec) {
        return i;
      }
    }
    return Math.max(0, acts.length - 1);
  }, [currentTime, actTimings, acts.length]);

  const activeAct = acts[activeActIndex] ?? acts[0];
  const activeTiming = actTimings[activeActIndex] ?? actTimings[0];
  const activeActProgress = Math.max(
    0,
    Math.min(
      1,
      (currentTime - activeTiming.startSec) / Math.max(0.1, activeTiming.durationSec)
    )
  );

  const activeCaption = useMemo(() => {
    return (
      allCaptions.find((c) => currentTime >= c.startSec && currentTime <= c.endSec)?.text ?? null
    );
  }, [allCaptions, currentTime]);

  useEffect(() => {
    if (!studioAudio) {
      setAudioObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(studioAudio.wavBlob);
    setAudioObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [studioAudio]);

  useEffect(() => {
    if (mainAudioRef.current) {
      mainAudioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      auditionAudioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || screeningSource !== 'interactive') return;
    let rafId = 0;
    lastFrameTsRef.current = performance.now();

    const tick = (now: number) => {
      const audio = mainAudioRef.current;
      if (audioObjectUrl && audio) {
        setCurrentTime(audio.currentTime);
        if (!audio.paused && !audio.ended) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      const dt = ((now - lastFrameTsRef.current) / 1000) * playbackRate;
      lastFrameTsRef.current = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, screeningSource, audioObjectUrl, playbackRate, totalDuration]);

  const togglePlayPause = () => {
    const audio = mainAudioRef.current;
    if (audioObjectUrl && audio) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        if (currentTime >= totalDuration - 0.2) {
          audio.currentTime = 0;
          setCurrentTime(0);
        }
        audio.playbackRate = playbackRate;
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTime >= totalDuration - 0.2) setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const seekTo = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, nextSec));
    setCurrentTime(clamped);
    if (mainAudioRef.current && audioObjectUrl) {
      mainAudioRef.current.currentTime = clamped;
    }
  };

  const jumpToAct = (actIndex: number, scrollToPlayer = false) => {
    const timing = actTimings[actIndex];
    if (!timing) return;
    setScreeningSource('interactive');
    seekTo(timing.startSec);
    if (scrollToPlayer) {
      document.getElementById('ep2-screening')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRenderVoiceover = async () => {
    if (isSynthesizing) return;
    setErrorMessage(null);
    setNoticeMessage(null);
    setIsSynthesizing(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await synthesizeEpisodeVoiceover({
        acts,
        voiceName,
        style: direction,
        pace: narrationPace,
        signal: controller.signal,
        onStep: (step) => setSynthProgress(step),
      });

      setStudioAudio(result);
      setCurrentTime(0);
      setScreeningSource('interactive');
      setNoticeMessage(
        `Episode 02 Studio Voiceover ready (${NARRATION_PACE_PRESETS[narrationPace].label} · ${formatTimecode(result.totalDurationSec)} · ${formatBytes(result.wavBlob.size)}). Press Play to screen or click WAV to download.`
      );
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to synthesize Episode 02 voiceover.'
        );
      }
    } finally {
      setIsSynthesizing(false);
      setSynthProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleAuditionClip = async (id: string, textToSpeak: string) => {
    if (auditioningId || isSynthesizing) return;
    setErrorMessage(null);
    setAuditioningId(id);
    auditionAudioRef.current?.pause();

    try {
      const wavBuf = await fetchActWavArrayBuffer({
        text: textToSpeak,
        voiceName,
        style: direction,
        pace: narrationPace,
      });
      const blob = normalizeWavTo48kHzBlob(wavBuf);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      auditionAudioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setAuditioningId((curr) => (curr === id ? null : curr));
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setAuditioningId((curr) => (curr === id ? null : curr));
      };
      await audio.play();
    } catch (err) {
      setAuditioningId(null);
      setErrorMessage(err instanceof Error ? err.message : 'Audition playback failed.');
    }
  };

  const handleSaveYoutubeEmbed = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ytInput.trim();
    if (!trimmed) {
      onSaveYoutubeUrl('');
      setScreeningSource('interactive');
      setYtError(null);
      setYtSavedNotice(true);
      setTimeout(() => setYtSavedNotice(false), 2200);
      return;
    }
    const parsed = extractYouTubeVideoId(trimmed);
    if (!parsed) {
      setYtError('Please paste a valid YouTube link (e.g. https://youtu.be/... or https://www.youtube.com/watch?v=...).');
      return;
    }
    onSaveYoutubeUrl(`https://www.youtube.com/watch?v=${parsed}`);
    setScreeningSource('youtube');
    setYtError(null);
    setYtSavedNotice(true);
    setTimeout(() => setYtSavedNotice(false), 2200);
  };

  const handleDownloadSrt = () => {
    const srt = buildYouTubeSrt(acts, actTimings);
    triggerTextDownload(
      'nigeria-1914-1929-episode-2.srt',
      srt,
      'application/x-subrip;charset=utf-8'
    );
    setNoticeMessage('Saved Episode 02 subtitles (nigeria-1914-1929-episode-2.srt).');
  };

  const handleCopyChapters = async () => {
    const txt = buildYouTubeChaptersTxt(acts, actTimings).replace(
      'Episode 03: Youth Movements & The Demand for Independence (1930 – 1945)',
      'Episode 02: Early Resistance & The Aba Women’s War (1914 – 1929)'
    );
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedChapters(true);
      setTimeout(() => setCopiedChapters(false), 2200);
    } catch {
      triggerTextDownload('nigeria-1914-1929-episode-2-chapters.txt', txt);
    }
  };

  const filteredRegions = EPISODE_2_REGIONS.filter(
    (node) => frontFilter === 'all' || node.front === frontFilter
  );
  const selectedRegion =
    filteredRegions.find((r) => r.id === activeRegionId) ??
    filteredRegions[0] ??
    EPISODE_2_REGIONS[0];

  const kb = activeAct.kenBurns;
  const liveScale = kb.fromScale + (kb.toScale - kb.fromScale) * activeActProgress;
  const liveX = kb.fromX + (kb.toX - kb.fromX) * activeActProgress;
  const liveY = kb.fromY + (kb.toY - kb.fromY) * activeActProgress;

  return (
    <div className="pb-20 space-y-16">
      <audio
        ref={mainAudioRef}
        src={audioObjectUrl ?? undefined}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Masthead */}
      <section className="pt-10 sm:pt-14 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-[#6B675E]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <button
              type="button"
              onClick={onOpenSeriesHub}
              className="hover:text-[#181816] underline-offset-4 hover:underline cursor-pointer"
            >
              Series Hub
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#14532D] font-medium">{EPISODE_2_META.episodeNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{EPISODE_2_META.eraRange}</span>
            <span aria-hidden="true">·</span>
            <span>Runtime {EPISODE_2_META.runtimeLabel}</span>
          </div>
          <span>6 Archival Plates · Full Interactive Monograph</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight text-[#181816] leading-[1.08] max-w-4xl text-balance">
          {EPISODE_2_META.title}
        </h1>

        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-3xl">
          {EPISODE_2_META.subtitle}
        </p>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-3 flex items-start justify-between gap-3 text-sm text-[#991B1B]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="p-0.5 rounded hover:bg-[#FEE2E2] text-[#991B1B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {noticeMessage && (
        <div
          role="status"
          className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-4 py-3 flex items-start justify-between gap-3 text-sm text-[#166534]"
        >
          <span>{noticeMessage}</span>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            aria-label="Dismiss notice"
            className="p-0.5 rounded hover:bg-[#DCFCE7] text-[#166534] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SECTION 1: Screening Room */}
      <section id="ep2-screening" className="scroll-mt-24">
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          {savedYtId && (
            <div className="px-6 py-3 border-b border-[#E2DFD7] bg-[#FAF9F7] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-[#EFECE5] rounded-lg">
                <button
                  type="button"
                  onClick={() => setScreeningSource('youtube')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    screeningSource === 'youtube'
                      ? 'bg-white text-[#181816] shadow-xs'
                      : 'text-[#57534E] hover:text-[#181816]'
                  }`}
                >
                  YouTube Screening
                </button>
                <button
                  type="button"
                  onClick={() => setScreeningSource('interactive')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    screeningSource === 'interactive'
                      ? 'bg-white text-[#181816] shadow-xs'
                      : 'text-[#57534E] hover:text-[#181816]'
                  }`}
                >
                  Interactive Archival Screener
                </button>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${savedYtId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#14532D] hover:underline"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {screeningSource === 'youtube' && savedYtId ? (
            <div className="aspect-video w-full bg-[#121312]">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${savedYtId}?rel=0&modestbranding=1`}
                title={EPISODE_2_META.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="relative aspect-video w-full bg-[#121312] overflow-hidden select-none">
              {acts.map((act, idx) => {
                const isActive = idx === activeActIndex;
                return (
                  <img
                    key={act.id}
                    src={act.plateSrc}
                    alt={act.plateAlt}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? `scale(${liveScale.toFixed(4)}) translate(${liveX.toFixed(2)}%, ${liveY.toFixed(2)}%)`
                        : `scale(${act.kenBurns.fromScale})`,
                    }}
                  />
                );
              })}

              <div
                className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/25 to-black/45"
                aria-hidden="true"
              />

              <div className="absolute top-0 inset-x-0 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-white/85">
                <span>
                  {EPISODE_2_META.seriesTitle} · {EPISODE_2_META.episodeNumber}
                </span>
                <span className="tabular-nums">
                  {activeAct.indexLabel} · {activeAct.plateNumber}
                </span>
              </div>

              {!isPlaying && currentTime === 0 && !isSynthesizing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <p className="font-mono text-xs tracking-widest uppercase text-[#E6B87A]">
                    {EPISODE_2_META.episodeNumber} · {EPISODE_2_META.eraRange}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl sm:text-4xl font-semibold text-white max-w-2xl text-balance leading-tight">
                    {EPISODE_2_META.title}
                  </h2>
                  <p className="mt-2.5 text-xs sm:text-sm text-white/80 max-w-lg">
                    {studioAudio
                      ? `Synced ${voiceName} Studio Voiceover ready (${formatTimecode(totalDuration)}).`
                      : 'Preview the 6-plate documentary timeline or render Studio Voiceover below.'}
                  </p>
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {studioAudio ? 'Play Screener with Voiceover' : 'Play Documentary Preview'}
                  </button>
                </div>
              )}

              <div className="absolute bottom-0 inset-x-0 px-5 sm:px-7 pb-5 space-y-3">
                {showCaptions && activeCaption && (isPlaying || currentTime > 0) && (
                  <div className="flex justify-center">
                    <p className="max-w-3xl text-center text-sm sm:text-base font-medium leading-relaxed text-white bg-black/75 px-4 py-2 rounded-lg">
                      {activeCaption}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-[#E6B87A]">
                      {activeAct.indexLabel} · {activeAct.frontTag}
                    </div>
                    <div className="font-serif text-lg sm:text-xl font-semibold text-white">
                      {activeAct.title}
                    </div>
                  </div>
                  <div className="text-xs italic font-serif text-white/75 hidden sm:block">
                    {activeAct.plateCaption}
                  </div>
                </div>
              </div>
            </div>
          )}

          {screeningSource === 'interactive' && (
            <div className="px-6 py-4 border-t border-[#E2DFD7] bg-[#FAF9F7] space-y-3">
              <div>
                <input
                  type="range"
                  aria-label="Episode 02 timeline scrubber"
                  min={0}
                  max={totalDuration}
                  step={0.1}
                  value={Math.min(currentTime, totalDuration)}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full accent-[#14532D] cursor-pointer"
                />
                <div className="mt-1.5 flex items-center justify-between gap-3 overflow-x-auto pb-0.5">
                  {acts.map((act, idx) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => jumpToAct(idx, false)}
                      className={`text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        idx === activeActIndex
                          ? 'text-[#14532D] font-semibold'
                          : 'text-[#6B675E] hover:text-[#181816]'
                      }`}
                    >
                      {act.indexLabel}: {act.shortTitle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] whitespace-nowrap shrink-0 cursor-pointer"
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

                  <button
                    type="button"
                    onClick={() => seekTo(0)}
                    aria-label="Restart screening"
                    className="p-2 rounded-lg text-[#57534E] hover:text-[#181816] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCaptions((p) => !p)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                      showCaptions
                        ? 'border-[#181816] bg-[#181816] text-white'
                        : 'border-[#D4CFC4] bg-white text-[#57534E] hover:text-[#181816]'
                    }`}
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    Captions
                  </button>

                  <div className="flex items-center gap-0.5 p-0.5 bg-[#EFECE5] rounded-lg">
                    {[0.85, 0.9, 1, 1.25].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md cursor-pointer ${
                          playbackRate === rate
                            ? 'bg-white text-[#181816] font-medium shadow-xs'
                            : 'text-[#57534E] hover:text-[#181816]'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 font-mono text-xs text-[#6B675E] tabular-nums">
                  <span>{studioAudio ? `Voiceover: ${voiceName}` : 'Visual screening'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#181816]">
                    {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Voiceover, Companion Downloads & YouTube URL Bar */}
          <div className="px-6 py-5 border-t border-[#E2DFD7] space-y-5 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSynthesizing}
                  onClick={() => void handleRenderVoiceover()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSynthesizing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Synthesizing Voiceover…
                    </>
                  ) : (
                    <>
                      <FileAudio className="w-3.5 h-3.5" />
                      {studioAudio ? 'Re-Render Studio Voiceover' : 'Render Studio Voiceover'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowVoiceDrawer((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4CFC4] bg-white text-[#57534E] text-xs font-medium hover:border-[#181816] hover:text-[#181816] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Voice &amp; Pace ({voiceName} · {NARRATION_PACE_PRESETS[narrationPace].label})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {studioAudio && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerWavDownload(
                        studioAudio.wavBlob,
                        'nigeria-1914-1929-episode-2-voiceover.wav'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4CFC4] text-xs font-medium text-[#181816] hover:border-[#181816] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    WAV
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadSrt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4CFC4] text-xs font-medium text-[#181816] hover:border-[#181816] cursor-pointer"
                >
                  <Subtitles className="w-3.5 h-3.5" />
                  .SRT
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyChapters()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4CFC4] text-xs font-medium text-[#181816] hover:border-[#181816] cursor-pointer"
                >
                  {copiedChapters ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#14532D]" />
                      Copied Chapters
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      YouTube Chapters
                    </>
                  )}
                </button>
              </div>
            </div>

            {isSynthesizing && synthProgress && (
              <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E2DFD7] space-y-2">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="font-medium text-[#181816]">{synthProgress.label}</span>
                  <button
                    type="button"
                    onClick={() => abortControllerRef.current?.abort()}
                    className="text-[#57534E] hover:text-[#DC2626] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="h-1.5 bg-[#E2DFD7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#14532D] transition-all duration-300"
                    style={{
                      width: `${Math.round((synthProgress.current / synthProgress.total) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {showVoiceDrawer && (
              <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#D4CFC4] space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-3">
                    <label
                      htmlFor="ep2-voice-select"
                      className="block text-xs font-medium text-[#181816] mb-1.5"
                    >
                      Narrator Voice
                    </label>
                    <select
                      id="ep2-voice-select"
                      value={voiceName}
                      onChange={(e) => {
                        setVoiceName(e.target.value as PrebuiltVoice);
                        setStudioAudio(null);
                      }}
                      className="w-full px-3 py-2 text-xs text-[#181816] bg-white border border-[#D4CFC4] rounded-lg"
                    >
                      {VOICE_PROFILES.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} — {v.register}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-4">
                    <span className="block text-xs font-medium text-[#181816] mb-1.5">
                      Narration Pace (baked into WAV)
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE5] rounded-lg">
                      {(['slow', 'measured', 'standard'] as const).map((paceKey) => (
                        <button
                          key={paceKey}
                          type="button"
                          onClick={() => {
                            setNarrationPace(paceKey);
                            setStudioAudio(null);
                          }}
                          className={`px-2 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            narrationPace === paceKey
                              ? 'bg-white text-[#181816] shadow-xs'
                              : 'text-[#57534E] hover:text-[#181816]'
                          }`}
                        >
                          {paceKey === 'slow' ? 'Slow' : paceKey === 'measured' ? 'Measured' : 'Standard'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="md:col-span-5">
                    <label
                      htmlFor="ep2-dir-input"
                      className="block text-xs font-medium text-[#181816] mb-1.5"
                    >
                      Voiceover Direction
                    </label>
                    <input
                      id="ep2-dir-input"
                      type="text"
                      value={direction}
                      onChange={(e) => {
                        setDirection(e.target.value);
                        setStudioAudio(null);
                      }}
                      className="w-full px-3 py-2 text-xs text-[#181816] bg-white border border-[#D4CFC4] rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2DFD7]">
                  <div className="font-mono text-[11px] text-[#6B675E] mb-2">
                    Nigerian Pronunciation Guide ({EPISODE_2_PRONUNCIATIONS.length} Terms)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {EPISODE_2_PRONUNCIATIONS.slice(0, 12).map((p) => (
                      <button
                        key={p.term}
                        type="button"
                        disabled={Boolean(auditioningId) || isSynthesizing}
                        onClick={() => void handleAuditionClip(`ep2-p-${p.term}`, p.defaultSpoken)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E2DFD7] bg-white text-xs text-[#181816] hover:border-[#181816] disabled:opacity-40 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3 text-[#14532D]" />
                        <span>{p.term}</span>
                        <span className="font-mono text-[11px] text-[#6B675E]">{p.defaultSpoken}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSaveYoutubeEmbed}
              className="pt-4 border-t border-[#E2DFD7] space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <label
                  htmlFor="ep2-youtube-url"
                  className="text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0"
                >
                  Plug in Episode 02 YouTube URL:
                </label>
                <input
                  id="ep2-youtube-url"
                  type="text"
                  value={ytInput}
                  onChange={(e) => {
                    setYtInput(e.target.value);
                    setYtError(null);
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="flex-1 px-3 py-1.5 text-xs font-mono text-[#181816] bg-[#FAF9F7] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {ytSavedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </>
                  ) : (
                    'Embed Video'
                  )}
                </button>
              </div>
              {ytError && <p className="text-xs text-[#DC2626]">{ytError}</p>}
            </form>
          </div>
        </div>
      </section>

      {/* SECTION 2: Six-Act Monograph */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-10">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section I · Full Narrative Chronicle</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            Two Fronts Against Colonial Rule (1914 – 1929)
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Read all six acts of Episode 02 alongside their six archival painting plates, pull quotes, and accession notes.
          </p>
        </div>

        <div className="space-y-14">
          {acts.map((act, idx) => {
            const paragraphs = act.displayText
              .split('\n')
              .map((p) => p.trim())
              .filter(Boolean);
            return (
              <article
                key={act.id}
                className="pt-8 border-t border-[#E2DFD7] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
              >
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 font-mono text-xs text-[#6B675E] tabular-nums">
                      <span className="text-[#14532D] font-medium">{act.indexLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{act.frontTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{act.timeRangeLabel}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => jumpToAct(idx, true)}
                        className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Jump to Screening
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(auditioningId) || isSynthesizing}
                        onClick={() => void handleAuditionClip(act.id, act.phoneticText)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#181816] disabled:opacity-40 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {auditioningId === act.id ? 'Playing…' : 'Listen'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181816]">
                      {act.title}
                    </h3>
                    <p className="text-xs font-mono text-[#6B675E] mt-1">{act.subtitle}</p>
                  </div>

                  <div className="space-y-4 max-w-2xl">
                    {paragraphs.map((para, pIdx) => (
                      <p
                        key={pIdx}
                        className={`text-[15px] sm:text-base leading-[1.8] text-[#292524] ${
                          pIdx === 0
                            ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-[0.9] first-letter:mt-1 first-letter:text-[#181816]'
                            : ''
                        }`}
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  {act.pullQuote && (
                    <blockquote className="pl-4 border-l-2 border-[#14532D] py-1 space-y-1">
                      <p className="font-serif italic text-base text-[#181816] leading-relaxed">
                        “{act.pullQuote}”
                      </p>
                      <footer className="font-mono text-[11px] text-[#6B675E]">
                        {act.pullQuoteAttribution}
                      </footer>
                    </blockquote>
                  )}
                </div>

                <aside className="lg:col-span-5 space-y-3">
                  <figure>
                    <div className="aspect-video rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#181816]">
                      <img
                        src={act.plateSrc}
                        alt={act.plateAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="mt-2 text-xs font-serif italic text-[#6B675E]">
                      {act.plateCaption}
                    </figcaption>
                  </figure>

                  <div className="pt-3 border-t border-[#E2DFD7] space-y-1.5">
                    <div className="font-mono text-[11px] text-[#14532D]">
                      {act.marginNote.label} · {act.marginNote.year}
                    </div>
                    <div className="font-serif text-sm font-semibold text-[#181816]">
                      {act.marginNote.title}
                    </div>
                    <p className="text-xs leading-relaxed text-[#57534E]">
                      {act.marginNote.body}
                    </p>
                  </div>
                </aside>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: Two Fronts Geography & Clifford Breakdown */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs text-[#14532D]">Section II · Geography &amp; Comparison</div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
              Coastal Presses &amp; The Southeastern Women’s Network
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            {(
              [
                { id: 'all', label: 'All Centers' },
                { id: 'urban', label: 'Urban Press Front' },
                { id: 'southeast', label: 'Women’s War Front' },
                { id: 'excluded', label: 'Excluded North' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFrontFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  frontFilter === opt.id
                    ? 'bg-white text-[#181816] shadow-xs'
                    : 'text-[#57534E] hover:text-[#181816]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Regional Cards + Detail */}
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 divide-y divide-[#E2DFD7] border-b lg:border-b-0 lg:border-r border-[#E2DFD7]">
            {filteredRegions.map((node) => {
              const selected = node.id === selectedRegion.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setActiveRegionId(node.id)}
                  className={`w-full text-left px-6 py-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    selected ? 'bg-[#F0FDF4]/70' : 'hover:bg-[#FAF9F7]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#181816]">{node.name}</div>
                    <div className="text-xs text-[#6B675E] truncate">{node.role}</div>
                  </div>
                  <span className="font-mono text-xs text-[#6B675E] whitespace-nowrap shrink-0">
                    {node.yearRange}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 bg-[#FAF9F7] flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#6B675E]">
                <span className="text-[#14532D] font-medium">
                  {selectedRegion.name}
                  {selectedRegion.phonetic ? ` (${selectedRegion.phonetic})` : ''} · {selectedRegion.region}
                </span>
                <span>{selectedRegion.yearRange}</span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#181816]">
                {selectedRegion.role}
              </h3>
              <p className="text-sm text-[#44403C] leading-relaxed">{selectedRegion.summary}</p>
            </div>
            <div className="pt-4 border-t border-[#E2DFD7] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setScreeningSource('interactive');
                  seekTo(selectedRegion.jumpSec);
                  document.getElementById('ep2-screening')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
              >
                Jump to scene in screening room →
              </button>
            </div>
          </div>
        </div>

        {/* 1922 Clifford Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {EPISODE_2_CLIFFORD_STATS.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#E2DFD7] rounded-xl p-5 space-y-1.5"
            >
              <div className="font-mono text-xs text-[#6B675E]">{stat.label}</div>
              <div className="font-serif text-3xl font-semibold text-[#14532D] tabular-nums">
                {stat.value}
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">{stat.detail}</p>
            </div>
          ))}
        </div>

        {/* Two Fronts Comparison Table */}
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DFD7] bg-[#FAF9F7] font-mono text-xs text-[#6B675E]">
                  <th className="py-3.5 px-6">Dimension</th>
                  <th className="py-3.5 px-6 text-[#181816]">Front I · Urban Press &amp; NNDP</th>
                  <th className="py-3.5 px-6 text-[#14532D]">Front II · Aba Women’s War</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7] text-sm">
                {EPISODE_2_COMPARISON.map((row) => (
                  <tr key={row.dimension} className="hover:bg-[#FAF9F7]">
                    <td className="py-3.5 px-6 font-medium text-[#181816] whitespace-nowrap">
                      {row.dimension}
                    </td>
                    <td className="py-3.5 px-6 text-[#44403C]">{row.frontOne}</td>
                    <td className="py-3.5 px-6 text-[#44403C]">{row.frontTwo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 4: Key Figures */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section III · Archival Dossier</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            Key Figures (1914 – 1929)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {EPISODE_2_FIGURES.map((fig) => (
            <article
              key={fig.id}
              className="bg-white border border-[#E2DFD7] rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#6B675E]">
                  <span>{fig.location}</span>
                  <span>{fig.eraNote}</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#181816]">{fig.name}</h3>
                <div className="text-xs font-medium text-[#14532D]">{fig.epithet}</div>
                <p className="text-sm text-[#44403C] leading-relaxed pt-1">{fig.summary}</p>
              </div>
              <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  disabled={Boolean(auditioningId) || isSynthesizing}
                  onClick={() => void handleAuditionClip(`fig2-${fig.id}`, fig.phonetic)}
                  className="inline-flex items-center gap-1 font-mono text-[#6B675E] hover:text-[#181816] disabled:opacity-40 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {auditioningId === `fig2-${fig.id}` ? 'Playing…' : fig.phonetic}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScreeningSource('interactive');
                    seekTo(fig.jumpSec);
                    document.getElementById('ep2-screening')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-[#14532D] font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Watch Scene
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Next Episode Banner */}
        <div className="p-6 sm:p-8 bg-[#181816] text-[#FAF9F7] rounded-xl flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs text-[#E6B87A]">Continue the Series · 1930 – 1945</div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold">
              Episode 03: Youth Movements &amp; The Demand for Independence
            </h3>
            <p className="text-sm text-white/75 leading-relaxed">
              Watch the newly released Episode 03 YouTube documentary alongside its interactive 6-plate monograph covering the NYM, the West African Pilot, the NCNC, and the 1945 General Strike.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenEpisode3}
            className="px-5 py-2.5 rounded-lg bg-[#FAF9F7] text-[#181816] text-xs font-semibold hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Watch Episode 03 →
          </button>
        </div>
      </section>
    </div>
  );
};
