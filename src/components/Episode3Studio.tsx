import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileAudio,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  EPISODE_3_ACTS,
  EPISODE_3_META,
  EPISODE_3_PRONUNCIATIONS,
  EpisodeAct,
  PronunciationEntry,
} from '../data/episode3';
import { VOICE_PROFILES } from '../data/presets';
import { AudioTake, PrebuiltVoice } from '../types/studio';
import {
  analyzeWavBlob,
  formatBytes,
  formatTimecode,
  triggerWavDownload,
} from '../utils/audio';
import {
  ActTiming,
  buildActCaptions,
  buildYouTubeChaptersTxt,
  buildYouTubeSrt,
  exportEpisodeVideo1080p,
  fetchActWavArrayBuffer,
  getDefaultActTimings,
  pickSupportedVideoCodec,
  SynthesizedEpisodeAudio,
  synthesizeEpisodeVoiceover,
  triggerTextDownload,
  VideoExportResult,
} from '../utils/episodeVideo';

interface Episode3StudioProps {
  onSaveMasterTake: (take: AudioTake) => Promise<void>;
  openExportSignal?: number;
}

export const Episode3Studio: React.FC<Episode3StudioProps> = ({
  onSaveMasterTake,
  openExportSignal = 0,
}) => {
  const [acts, setActs] = useState<EpisodeAct[]>(() =>
    EPISODE_3_ACTS.map((a) => ({ ...a }))
  );
  const [pronunciations, setPronunciations] = useState<PronunciationEntry[]>(() =>
    EPISODE_3_PRONUNCIATIONS.map((p) => ({ ...p }))
  );

  // Voice & direction settings
  const [voiceName, setVoiceName] = useState<PrebuiltVoice>(EPISODE_3_META.defaultVoice);
  const [direction, setDirection] = useState<string>(EPISODE_3_META.defaultDirection);

  // Screening playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [selectedActId, setSelectedActId] = useState<string>(EPISODE_3_ACTS[0].id);
  const [scriptViewMode, setScriptViewMode] = useState<'phonetic' | 'display'>('phonetic');

  // Synthesized master voiceover audio state
  const [studioAudio, setStudioAudio] = useState<SynthesizedEpisodeAudio | null>(null);
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [isSynthesizingAll, setIsSynthesizingAll] = useState<boolean>(false);
  const [synthProgress, setSynthProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);

  // Single-act & pronunciation audition state
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null);

  // 1080p Video Export panel state
  const [showExportPanel, setShowExportPanel] = useState<boolean>(false);
  const [exportScope, setExportScope] = useState<'preview' | 'full'>('full');
  const [exportAudioMode, setExportAudioMode] = useState<'studio' | 'upload' | 'silent'>('studio');
  const [uploadedAudioFile, setUploadedAudioFile] = useState<File | null>(null);
  const [burnSubtitles, setBurnSubtitles] = useState<boolean>(true);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<{
    phase: string;
    percent: number;
    detail: string;
  } | null>(null);
  const [lastExportResult, setLastExportResult] = useState<VideoExportResult | null>(null);

  // Status & errors
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [copiedChapters, setCopiedChapters] = useState<boolean>(false);

  const mainAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastFrameTsRef = useRef<number>(0);
  const exportSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openExportSignal === 0) return;
    setShowExportPanel(true);
    window.setTimeout(() => {
      exportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [openExportSignal]);

  // Resolve timings (use exact synthesized audio timings if available, otherwise script timestamps)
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

  // All captions timed to active timeline
  const allCaptions = useMemo(() => {
    return acts.flatMap((act, idx) =>
      buildActCaptions(act.displayText, actTimings[idx].startSec, actTimings[idx].durationSec)
    );
  }, [acts, actTimings]);

  // Determine current active act from currentTime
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
      allCaptions.find((c) => currentTime >= c.startSec && currentTime <= c.endSec)?.text ??
      null
    );
  }, [allCaptions, currentTime]);

  const canRecordVideo = useMemo(
    () => pickSupportedVideoCodec(exportAudioMode !== 'silent') !== null,
    [exportAudioMode]
  );

  // Manage object URL lifecycle for synthesized master WAV
  useEffect(() => {
    if (!studioAudio) {
      setAudioObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(studioAudio.wavBlob);
    setAudioObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [studioAudio]);

  // Sync playbackRate to audio element
  useEffect(() => {
    if (mainAudioRef.current) {
      mainAudioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Cleanup active export/synthesis on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (auditionAudioRef.current) {
        auditionAudioRef.current.pause();
      }
    };
  }, []);

  // Playback clock: driven by real audio when studioAudio is loaded, or smooth visual clock otherwise
  useEffect(() => {
    if (!isPlaying) return;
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
  }, [isPlaying, audioObjectUrl, playbackRate, totalDuration]);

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
      if (currentTime >= totalDuration - 0.2) {
        setCurrentTime(0);
      }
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

  const jumpToAct = (actIndex: number) => {
    const timing = actTimings[actIndex];
    if (!timing) return;
    setSelectedActId(acts[actIndex].id);
    seekTo(timing.startSec);
  };

  const handleRenderFullVoiceover = async () => {
    if (isSynthesizingAll || isExportingVideo) return;
    setErrorMessage(null);
    setNoticeMessage(null);
    setIsSynthesizingAll(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await synthesizeEpisodeVoiceover({
        acts,
        voiceName,
        style: direction,
        signal: controller.signal,
        onStep: (step) => setSynthProgress(step),
      });

      setStudioAudio(result);
      setCurrentTime(0);
      setNoticeMessage(
        `Rendered complete 6-act Episode 03 Studio Voiceover (${formatTimecode(result.totalDurationSec)} · ${formatBytes(result.wavBlob.size)}).`
      );

      // Archive master narration into Sonora Studio's Take Library
      try {
        const { peaks, durationSec, sampleRate } = await analyzeWavBlob(result.wavBlob, 128);
        const combinedDisplay = acts.map((a) => `${a.indexLabel}: ${a.displayText}`).join('\n\n');
        await onSaveMasterTake({
          id: `ep3-master-${Date.now()}`,
          title: `${EPISODE_3_META.episodeNumber}: ${EPISODE_3_META.title}`,
          createdAt: Date.now(),
          mode: 'single',
          delivery: 'wav',
          model: 'gemini-3.8-flash-lite-tts',
          voiceSummary: `${voiceName} · Episode 03 Master`,
          styleSummary: direction,
          scriptText: combinedDisplay,
          durationSec,
          byteLength: result.wavBlob.size,
          sampleRate,
          wavBlob: result.wavBlob,
          peaks,
        });
      } catch {
        // Non-blocking archive failure
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to synthesize Episode 03 voiceover.'
        );
      }
    } finally {
      setIsSynthesizingAll(false);
      setSynthProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleAuditionClip = async (id: string, textToSpeak: string) => {
    if (auditioningId || isSynthesizingAll || isExportingVideo) return;
    setErrorMessage(null);
    setAuditioningId(id);

    if (auditionAudioRef.current) {
      auditionAudioRef.current.pause();
    }

    try {
      const wavBuf = await fetchActWavArrayBuffer({
        text: textToSpeak,
        voiceName,
        style: direction,
      });
      const blob = new Blob([wavBuf], { type: 'audio/wav' });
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

  const handleStartVideoExport = async () => {
    if (isExportingVideo || isSynthesizingAll) return;
    if (exportAudioMode === 'upload' && !uploadedAudioFile) {
      setErrorMessage('Please select an audio file (.wav, .mp3, or .m4a) to merge with the video.');
      return;
    }

    setErrorMessage(null);
    setNoticeMessage(null);
    setIsExportingVideo(true);
    setIsPlaying(false);
    mainAudioRef.current?.pause();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await exportEpisodeVideo1080p({
        acts,
        scope: exportScope,
        audioMode: exportAudioMode,
        voiceName,
        style: direction,
        uploadedAudioFile,
        burnSubtitles,
        existingStudioAudio: exportScope === 'full' ? studioAudio : null,
        signal: controller.signal,
        onProgress: (prog) => setExportProgress(prog),
      });

      setLastExportResult(result);

      // Automatically trigger download
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      setNoticeMessage(
        `Exported ${result.filename} (${formatTimecode(result.durationSec)} · ${formatBytes(result.blob.size)}).`
      );
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrorMessage(err instanceof Error ? err.message : '1080p video export failed.');
      }
    } finally {
      setIsExportingVideo(false);
      setExportProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleCancelOperation = () => {
    abortControllerRef.current?.abort();
  };

  const handleUpdatePronunciation = (id: string, nextPhonetic: string) => {
    const prevEntry = pronunciations.find((p) => p.id === id);
    setPronunciations((list) =>
      list.map((item) =>
        item.id === id ? { ...item, phoneticSpelling: nextPhonetic } : item
      )
    );
    if (prevEntry && prevEntry.phoneticSpelling && nextPhonetic.trim()) {
      const oldVal = prevEntry.phoneticSpelling;
      const escaped = oldVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'g');
      setActs((prevActs) =>
        prevActs.map((act) => ({
          ...act,
          phoneticText: act.phoneticText.replace(regex, nextPhonetic),
        }))
      );
      setStudioAudio(null);
    }
  };

  const handleUpdateActText = (
    actId: string,
    field: 'phoneticText' | 'displayText',
    value: string
  ) => {
    setActs((prev) =>
      prev.map((act) => (act.id === actId ? { ...act, [field]: value } : act))
    );
    if (field === 'phoneticText') {
      setStudioAudio(null);
    }
  };

  const handleDownloadSrt = () => {
    const srt = buildYouTubeSrt(acts, actTimings);
    triggerTextDownload(
      'nigeria-1930-1945-episode-3.srt',
      srt,
      'application/x-subrip;charset=utf-8'
    );
    setNoticeMessage('Downloaded YouTube subtitles (nigeria-1930-1945-episode-3.srt).');
  };

  const handleDownloadChapters = () => {
    const txt = buildYouTubeChaptersTxt(acts, actTimings);
    triggerTextDownload('nigeria-1930-1945-episode-3-youtube-chapters.txt', txt);
    setNoticeMessage('Downloaded YouTube description and chapter timestamps (.txt).');
  };

  const handleCopyChapters = async () => {
    const txt = buildYouTubeChaptersTxt(acts, actTimings);
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedChapters(true);
      setTimeout(() => setCopiedChapters(false), 2200);
    } catch {
      handleDownloadChapters();
    }
  };

  // Compute CSS Ken Burns transform for live screening viewport
  const kb = activeAct.kenBurns;
  const liveScale = kb.fromScale + (kb.toScale - kb.fromScale) * activeActProgress;
  const liveX = kb.fromX + (kb.toX - kb.fromX) * activeActProgress;
  const liveY = kb.fromY + (kb.toY - kb.fromY) * activeActProgress;

  const selectedAct = acts.find((a) => a.id === selectedActId) ?? activeAct;

  return (
    <div className="space-y-6">
      {/* Hidden bound <audio> for master narration playback */}
      <audio
        ref={mainAudioRef}
        src={audioObjectUrl ?? undefined}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Error / Status banners */}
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

      {/* Cinema Screening & Production Deck */}
      <section className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden">
        {/* 16:9 Archival Cinema Viewport */}
        <div className="relative aspect-video w-full bg-[#111315] overflow-hidden select-none">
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

          {/* Measured documentary contrast scrims */}
          <div
            className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/25 to-black/45"
            aria-hidden="true"
          />

          {/* Top archival header overlay */}
          <div className="absolute top-0 inset-x-0 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-white/85">
            <span>
              {EPISODE_3_META.seriesTitle} · {EPISODE_3_META.episodeNumber}
            </span>
            <span className="tabular-nums">
              {activeAct.indexLabel} · {activeAct.eraLabel}
            </span>
          </div>

          {/* Center play button when paused at 0:00 */}
          {!isPlaying && currentTime === 0 && !isSynthesizingAll && !isExportingVideo && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <p className="font-mono text-xs tracking-widest uppercase text-[#E6B87A] mb-2">
                {EPISODE_3_META.episodeNumber} · {EPISODE_3_META.eraRange}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-white max-w-2xl text-balance leading-tight">
                {EPISODE_3_META.title}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 max-w-xl mt-2.5">
                {studioAudio
                  ? 'Studio voiceover synced and ready for full screening.'
                  : 'Preview the visual timeline or render the 6-act Gemini Studio Voiceover below.'}
              </p>
              <button
                type="button"
                onClick={togglePlayPause}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E54826] text-white text-xs font-semibold hover:bg-[#CF3D1E] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {studioAudio ? 'Play Screener with Voiceover' : 'Preview Visual Timeline'}
              </button>
            </div>
          )}

          {/* Bottom lower-third & live subtitles */}
          <div className="absolute bottom-0 inset-x-0 px-5 sm:px-7 pb-5 space-y-3">
            {showCaptions && activeCaption && (isPlaying || currentTime > 0) && (
              <div className="flex justify-center">
                <p className="max-w-3xl text-center text-sm sm:text-base font-medium leading-relaxed text-white bg-black/70 px-4 py-2 rounded-lg backdrop-blur-xs">
                  {activeCaption}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#E6B87A]">
                  {activeAct.indexLabel} · {activeAct.eraLabel}
                </div>
                <div className="font-display text-base sm:text-lg font-semibold text-white">
                  {activeAct.title}
                </div>
              </div>
              <div className="text-xs text-white/75 hidden sm:block">
                {activeAct.plateCaption}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Screening Timeline & Transport Bar */}
        <div className="px-6 py-4 border-b border-[#ECEEF1] space-y-3 bg-[#FAFBFB]">
          {/* Scrubber bar with act markers */}
          <div className="relative pt-1">
            <input
              type="range"
              aria-label="Episode 03 timeline scrubber"
              min={0}
              max={totalDuration}
              step={0.1}
              value={Math.min(currentTime, totalDuration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="w-full accent-[#E54826] cursor-pointer"
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
              {acts.map((act, idx) => {
                const active = idx === activeActIndex;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => jumpToAct(idx)}
                    className={`text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#E54826] font-medium'
                        : 'text-[#5B6470] hover:text-[#111315]'
                    }`}
                  >
                    {act.indexLabel}: {act.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transport controls row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayPause}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-medium hover:bg-[#2A2F36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                aria-label="Restart episode"
                title="Restart episode"
                className="p-2 rounded-lg text-[#5B6470] hover:text-[#111315] hover:bg-[#ECEEF1] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowCaptions((prev) => !prev)}
                aria-pressed={showCaptions}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showCaptions
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-[#DCE0E6] bg-white text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" />
                Captions
              </button>

              <div className="flex items-center gap-0.5 p-0.5 bg-[#ECEEF1] rounded-lg" role="group" aria-label="Playback speed">
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-white text-[#111315] font-medium shadow-xs'
                        : 'text-[#5B6470] hover:text-[#111315]'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#5B6470]">
              <span>
                {studioAudio ? `Voiceover: ${voiceName}` : 'Visual preview (no audio rendered yet)'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111315]">
                {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
              </span>
            </div>
          </div>
        </div>

        {/* Voiceover & YouTube Export Controls Bar */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3">
              <label
                htmlFor="ep3-voice-select"
                className="block text-xs font-medium text-[#111315] mb-1.5"
              >
                Narrator Voice
              </label>
              <select
                id="ep3-voice-select"
                value={voiceName}
                onChange={(e) => {
                  setVoiceName(e.target.value as PrebuiltVoice);
                  setStudioAudio(null);
                }}
                className="w-full px-3 py-2 text-sm text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315]"
              >
                {VOICE_PROFILES.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} — {v.register}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="ep3-direction-input"
                className="block text-xs font-medium text-[#111315] mb-1.5"
              >
                Documentary Delivery Direction
              </label>
              <input
                id="ep3-direction-input"
                type="text"
                value={direction}
                onChange={(e) => {
                  setDirection(e.target.value);
                  setStudioAudio(null);
                }}
                className="w-full px-3 py-2 text-sm text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315]"
              />
            </div>

            <div className="lg:col-span-5 flex flex-wrap lg:justify-end items-center gap-2.5">
              <button
                type="button"
                disabled={isSynthesizingAll || isExportingVideo}
                onClick={() => void handleRenderFullVoiceover()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#111315] bg-white text-[#111315] text-xs font-semibold hover:bg-[#F6F7F8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSynthesizingAll ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Synthesizing…
                  </>
                ) : (
                  <>
                    <FileAudio className="w-3.5 h-3.5" />
                    {studioAudio ? 'Re-Render Voiceover' : 'Render Studio Voiceover'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowExportPanel((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E54826] text-white text-xs font-semibold hover:bg-[#CF3D1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                Export 1080p Video
              </button>
            </div>
          </div>

          {/* Live Voiceover Synthesis Progress */}
          {isSynthesizingAll && synthProgress && (
            <div className="p-4 rounded-lg bg-[#FAFBFB] border border-[#E2E5E9] space-y-2">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="font-medium text-[#111315]">{synthProgress.label}</span>
                <button
                  type="button"
                  onClick={handleCancelOperation}
                  className="text-[#5B6470] hover:text-[#DC2626] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="h-1.5 bg-[#E2E5E9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E54826] transition-all duration-300"
                  style={{
                    width: `${Math.round((synthProgress.current / synthProgress.total) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Expandable 1080p YouTube Video Export Studio */}
          {showExportPanel && (
            <div
              ref={exportSectionRef}
              className="p-5 rounded-xl bg-[#FAFBFB] border border-[#DCE0E6] space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#111315]">
                    1080p YouTube Video Export
                  </h3>
                  <p className="text-xs text-[#5B6470] mt-0.5">
                    Renders 1920×1080 @ 30 fps archival Ken Burns video directly in your browser with synchronized audio and optional burned-in subtitles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExportPanel(false)}
                  aria-label="Close export panel"
                  className="p-1 rounded text-[#5B6470] hover:text-[#111315] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Scope */}
                <div>
                  <span className="block text-xs font-medium text-[#111315] mb-2">
                    Export Scope
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#ECEEF1] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setExportScope('preview')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        exportScope === 'preview'
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#5B6470] hover:text-[#111315]'
                      }`}
                    >
                      Prologue (~55s)
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportScope('full')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        exportScope === 'full'
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#5B6470] hover:text-[#111315]'
                      }`}
                    >
                      Full (6 Acts)
                    </button>
                  </div>
                </div>

                {/* Audio Source */}
                <div>
                  <span className="block text-xs font-medium text-[#111315] mb-2">
                    Audio Track
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#ECEEF1] rounded-lg">
                    {(
                      [
                        { id: 'studio', label: 'Studio TTS' },
                        { id: 'upload', label: 'Upload' },
                        { id: 'silent', label: 'Silent' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExportAudioMode(opt.id)}
                        className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          exportAudioMode === opt.id
                            ? 'bg-white text-[#111315] shadow-xs'
                            : 'text-[#5B6470] hover:text-[#111315]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Burn-in Subtitles */}
                <div>
                  <span className="block text-xs font-medium text-[#111315] mb-2">
                    On-Screen Subtitles
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#ECEEF1] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setBurnSubtitles(true)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        burnSubtitles
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#5B6470] hover:text-[#111315]'
                      }`}
                    >
                      Burned In
                    </button>
                    <button
                      type="button"
                      onClick={() => setBurnSubtitles(false)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        !burnSubtitles
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#5B6470] hover:text-[#111315]'
                      }`}
                    >
                      Clean Video
                    </button>
                  </div>
                </div>
              </div>

              {exportAudioMode === 'upload' && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadedAudioFile ? uploadedAudioFile.name : 'Choose Audio File (.wav, .mp3)'}
                    <input
                      type="file"
                      accept="audio/*"
                      className="sr-only"
                      onChange={(e) => setUploadedAudioFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  {uploadedAudioFile && (
                    <span className="text-xs font-mono text-[#5B6470] tabular-nums">
                      {formatBytes(uploadedAudioFile.size)}
                    </span>
                  )}
                </div>
              )}

              {/* Export Progress Bar */}
              {isExportingVideo && exportProgress && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-[#111315]">
                      {exportProgress.phase} · {exportProgress.detail}
                    </span>
                    <span className="font-mono tabular-nums text-[#E54826]">
                      {exportProgress.percent}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#E2E5E9] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E54826] transition-all duration-200"
                      style={{ width: `${exportProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-t border-[#E2E5E9]">
                <p className="text-xs text-[#5B6470]">
                  {exportScope === 'preview'
                    ? 'Fast ~55-second test render of The Hook to check pacing and pronunciation.'
                    : 'Real-time 1080p capture across all 6 acts. Keep this tab open until export completes.'}
                </p>

                <div className="flex items-center gap-2.5">
                  {lastExportResult && !isExportingVideo && (
                    <button
                      type="button"
                      onClick={() => {
                        const url = URL.createObjectURL(lastExportResult.blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = lastExportResult.filename;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Re-download Last Video
                    </button>
                  )}

                  {isExportingVideo ? (
                    <button
                      type="button"
                      onClick={handleCancelOperation}
                      className="px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-semibold hover:bg-[#2A2F36] cursor-pointer"
                    >
                      Cancel Export
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canRecordVideo || isSynthesizingAll}
                      onClick={() => void handleStartVideoExport()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E54826] text-white text-xs font-semibold hover:bg-[#CF3D1E] disabled:opacity-45 cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5" />
                      Start 1080p Render
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Companion YouTube Export Files Row */}
          <div className="pt-4 border-t border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#5B6470]">
              YouTube companion files:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!studioAudio}
                onClick={() => {
                  if (!studioAudio) return;
                  triggerWavDownload(
                    studioAudio.wavBlob,
                    'nigeria-1930-1945-episode-3-voiceover.wav'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Master WAV
              </button>

              <button
                type="button"
                onClick={handleDownloadSrt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Subtitles className="w-3.5 h-3.5" />
                Subtitles (.srt)
              </button>

              <button
                type="button"
                onClick={handleDownloadChapters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Chapters (.txt)
              </button>

              <button
                type="button"
                onClick={() => void handleCopyChapters()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedChapters ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Chapters
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Workspace: 6-Act Chronicle Script Editor + Pronunciation Guide */}
      <div className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: 6-Act Script & Archival Chronicle */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E2E5E9]">
          <div className="px-6 py-4 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111315]">
                Episode 03 Script &amp; Acts
              </h2>
              <p className="text-xs text-[#5B6470] mt-0.5">
                Edit phonetic voiceover phrasing or clean display subtitles per act, or audition any act individually.
              </p>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Script view mode">
              <button
                type="button"
                onClick={() => setScriptViewMode('phonetic')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scriptViewMode === 'phonetic'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Phonetic TTS
              </button>
              <button
                type="button"
                onClick={() => setScriptViewMode('display')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scriptViewMode === 'display'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Subtitle Display
              </button>
            </div>
          </div>

          {/* Act Selector Strip */}
          <div className="px-6 py-3 border-b border-[#ECEEF1] bg-[#FAFBFB] flex items-center gap-4 overflow-x-auto">
            {acts.map((act, idx) => {
              const isSelected = act.id === selectedAct.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => jumpToAct(idx)}
                  className={`text-xs pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-[#E54826] text-[#111315] font-semibold'
                      : 'border-transparent text-[#5B6470] hover:text-[#111315]'
                  }`}
                >
                  {act.indexLabel} · {act.shortTitle}
                </button>
              );
            })}
          </div>

          {/* Active Act Editor */}
          <div className="p-6 space-y-4 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#5B6470] tabular-nums">
                  <span>{selectedAct.indexLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedAct.eraLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {formatTimecode(selectedAct.startSec)} – {formatTimecode(selectedAct.endSec)}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#111315] mt-1">
                  {selectedAct.title}
                </h3>
              </div>

              <button
                type="button"
                disabled={Boolean(auditioningId) || isSynthesizingAll || isExportingVideo}
                onClick={() =>
                  void handleAuditionClip(selectedAct.id, selectedAct.phoneticText)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {auditioningId === selectedAct.id ? 'Playing Act…' : 'Audition Act'}
              </button>
            </div>

            <div>
              <label htmlFor="ep3-act-textarea" className="sr-only">
                {scriptViewMode === 'phonetic'
                  ? 'Phonetic voiceover script'
                  : 'On-screen subtitle text'}
              </label>
              <textarea
                id="ep3-act-textarea"
                rows={9}
                value={
                  scriptViewMode === 'phonetic'
                    ? selectedAct.phoneticText
                    : selectedAct.displayText
                }
                onChange={(e) =>
                  handleUpdateActText(
                    selectedAct.id,
                    scriptViewMode === 'phonetic' ? 'phoneticText' : 'displayText',
                    e.target.value
                  )
                }
                className="w-full p-4 text-[15px] leading-[1.7] text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315] resize-y"
              />
            </div>

            <div className="pt-2 border-t border-[#ECEEF1] space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6470]">
                <span className="font-medium text-[#111315]">Key figures:</span>
                <span>{selectedAct.keyFigures.join(' · ')}</span>
              </div>
              <p className="text-xs text-[#5B6470] leading-relaxed">
                {selectedAct.historicalNote}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Pronunciation Guide */}
        <aside className="lg:col-span-5 xl:col-span-4 flex flex-col">
          <div className="px-6 py-4 border-b border-[#ECEEF1]">
            <h2 className="font-display text-base font-semibold text-[#111315]">
              Pronunciation Guide
            </h2>
            <p className="text-xs text-[#5B6470] mt-0.5">
              Phonetic spellings keep Nigerian names accurate in TTS while captions display standard historical orthography.
            </p>
          </div>

          <div className="divide-y divide-[#ECEEF1] flex-1">
            {pronunciations.map((entry) => {
              const isTesting = auditioningId === entry.id;
              return (
                <div key={entry.id} className="px-6 py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#111315]">
                      {entry.displayTerm}
                    </span>
                    <button
                      type="button"
                      disabled={Boolean(auditioningId) || isSynthesizingAll || isExportingVideo}
                      onClick={() =>
                        void handleAuditionClip(entry.id, entry.phoneticSpelling)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E5E9] bg-white text-xs text-[#111315] hover:border-[#111315] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      {isTesting ? 'Playing…' : 'Test'}
                    </button>
                  </div>
                  <input
                    type="text"
                    aria-label={`Phonetic spelling for ${entry.displayTerm}`}
                    value={entry.phoneticSpelling}
                    onChange={(e) => handleUpdatePronunciation(entry.id, e.target.value)}
                    className="w-full px-2.5 py-1 text-xs font-mono text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-md focus:outline-none focus:border-[#111315]"
                  />
                  <p className="text-xs text-[#6B7480]">{entry.context}</p>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
