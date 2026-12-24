import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileAudio,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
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
  NARRATION_PACE_PRESETS,
  NarrationPace,
  PronunciationEntry,
} from '../data/episode3';
import vercelTtsSource from '../../api/tts.ts?raw';
import vercelConfigSource from '../../vercel.json?raw';
import { VOICE_PROFILES } from '../data/presets';
import {
  EPISODE_3_CHRONOLOGY,
  EPISODE_3_FIGURES,
  EPISODE_3_REGIONAL_NODES,
  extractYouTubeVideoId,
} from '../data/series';
import { PrebuiltVoice } from '../types/studio';
import { formatBytes, formatTimecode, triggerWavDownload } from '../utils/audio';
import {
  ActTiming,
  buildActCaptions,
  buildYouTubeChaptersTxt,
  buildYouTubeSrt,
  exportEpisodeVideo1080p,
  fetchActWavArrayBuffer,
  getDefaultActTimings,
  normalizeWavTo48kHzBlob,
  pickSupportedVideoCodec,
  SynthesizedEpisodeAudio,
  synthesizeEpisodeVoiceover,
  triggerTextDownload,
  VideoExportResult,
} from '../utils/episodeVideo';

interface Episode3MonographProps {
  youtubeUrl: string;
  onSaveYoutubeUrl: (url: string) => void;
  openExportSignal: number;
  onOpenSeriesHub: () => void;
}

export const Episode3Monograph: React.FC<Episode3MonographProps> = ({
  youtubeUrl,
  onSaveYoutubeUrl,
  openExportSignal,
  onOpenSeriesHub,
}) => {
  const [acts, setActs] = useState<EpisodeAct[]>(() =>
    EPISODE_3_ACTS.map((a) => ({ ...a }))
  );
  const [pronunciations, setPronunciations] = useState<PronunciationEntry[]>(() =>
    EPISODE_3_PRONUNCIATIONS.map((p) => ({ ...p }))
  );

  // Screening mode: interactive archival screener vs embedded YouTube video
  const savedYtId = extractYouTubeVideoId(youtubeUrl);
  const [screeningSource, setScreeningSource] = useState<'interactive' | 'youtube'>(
    savedYtId ? 'youtube' : 'interactive'
  );
  const [ytInput, setYtInput] = useState<string>(youtubeUrl);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytSavedNotice, setYtSavedNotice] = useState<boolean>(false);

  // Voice, pace & direction settings
  const [voiceName, setVoiceName] = useState<PrebuiltVoice>(EPISODE_3_META.defaultVoice);
  const [narrationPace, setNarrationPace] = useState<NarrationPace>(EPISODE_3_META.defaultPace);
  const [direction, setDirection] = useState<string>(EPISODE_3_META.defaultDirection);

  // Screening playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showVoiceStudioDrawer, setShowVoiceStudioDrawer] = useState<boolean>(false);
  const [activeRegionId, setActiveRegionId] = useState<string>(
    EPISODE_3_REGIONAL_NODES[0].id
  );
  const [regionFilter, setRegionFilter] = useState<
    'All' | 'Press Network' | 'Youth Politics' | 'Labor & Strike'
  >('All');

  // Synthesized master voiceover audio
  const [studioAudio, setStudioAudio] = useState<SynthesizedEpisodeAudio | null>(null);
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [isSynthesizingAll, setIsSynthesizingAll] = useState<boolean>(false);
  const [synthProgress, setSynthProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);

  // Audition playback
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null);

  // 1080p YouTube Video Export modal/panel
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

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [copiedChapters, setCopiedChapters] = useState<boolean>(false);

  const mainAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastFrameTsRef = useRef<number>(0);
  const exportSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openExportSignal === 0) return;
    setScreeningSource('interactive');
    setShowExportPanel(true);
    window.setTimeout(() => {
      exportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [openExportSignal]);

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
      allCaptions.find((c) => currentTime >= c.startSec && currentTime <= c.endSec)?.text ??
      null
    );
  }, [allCaptions, currentTime]);

  const canRecordVideo = useMemo(
    () => pickSupportedVideoCodec(exportAudioMode !== 'silent') !== null,
    [exportAudioMode]
  );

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

  const jumpToActAndScroll = (actIndex: number, scrollToPlayer = false) => {
    const timing = actTimings[actIndex];
    if (!timing) return;
    setScreeningSource('interactive');
    seekTo(timing.startSec);
    if (scrollToPlayer) {
      document.getElementById('screening')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
        pace: narrationPace,
        signal: controller.signal,
        onStep: (step) => setSynthProgress(step),
      });

      setStudioAudio(result);
      setCurrentTime(0);
      setScreeningSource('interactive');
      setNoticeMessage(
        `Studio Voiceover ready (${NARRATION_PACE_PRESETS[narrationPace].label} · ${formatTimecode(result.totalDurationSec)} · ${formatBytes(result.wavBlob.size)}). Press Play to screen, click WAV to download, or export your 1080p YouTube video.`
      );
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

  const handleStartVideoExport = async () => {
    if (isExportingVideo || isSynthesizingAll) return;
    if (exportAudioMode === 'upload' && !uploadedAudioFile) {
      setErrorMessage('Please choose an audio file (.wav, .mp3, or .m4a) to merge with the video.');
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
        pace: narrationPace,
        uploadedAudioFile,
        burnSubtitles,
        existingStudioAudio: exportScope === 'full' ? studioAudio : null,
        signal: controller.signal,
        onProgress: (prog) => setExportProgress(prog),
      });

      setLastExportResult(result);

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      setNoticeMessage(
        `Saved ${result.filename} (${formatTimecode(result.durationSec)} · ${formatBytes(result.blob.size)}) to your downloads.`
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
    const parsedId = extractYouTubeVideoId(trimmed);
    if (!parsedId) {
      setYtError('Please paste a valid YouTube link (e.g. https://youtu.be/... or https://www.youtube.com/watch?v=...).');
      return;
    }
    onSaveYoutubeUrl(`https://www.youtube.com/watch?v=${parsedId}`);
    setScreeningSource('youtube');
    setYtError(null);
    setYtSavedNotice(true);
    setTimeout(() => setYtSavedNotice(false), 2200);
  };

  const handleUpdatePronunciation = (id: string, nextPhonetic: string) => {
    const prevEntry = pronunciations.find((p) => p.id === id);
    setPronunciations((list) =>
      list.map((item) =>
        item.id === id ? { ...item, phoneticSpelling: nextPhonetic } : item
      )
    );
    if (prevEntry && prevEntry.phoneticSpelling && nextPhonetic.trim()) {
      const escaped = prevEntry.phoneticSpelling.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

  const handleUpdateActPhonetic = (actId: string, nextPhonetic: string) => {
    setActs((prev) =>
      prev.map((act) => (act.id === actId ? { ...act, phoneticText: nextPhonetic } : act))
    );
    setStudioAudio(null);
  };

  const handleDownloadSrt = () => {
    const srt = buildYouTubeSrt(acts, actTimings);
    triggerTextDownload(
      'nigeria-1930-1945-episode-3.srt',
      srt,
      'application/x-subrip;charset=utf-8'
    );
    setNoticeMessage('Saved YouTube subtitles (nigeria-1930-1945-episode-3.srt) to your downloads.');
  };

  const handleDownloadChapters = () => {
    const txt = buildYouTubeChaptersTxt(acts, actTimings);
    triggerTextDownload('nigeria-1930-1945-episode-3-youtube-chapters.txt', txt);
    setNoticeMessage('Saved YouTube description and chapter timestamps (.txt) to your downloads.');
  };

  const handleDownloadVercelTts = () => {
    triggerTextDownload('tts.ts', vercelTtsSource, 'text/plain;charset=utf-8');
    setNoticeMessage('Saved tts.ts to your downloads. Place it inside an api/ folder (api/tts.ts) in your Vercel repository.');
  };

  const handleDownloadVercelConfig = () => {
    triggerTextDownload('vercel.json', vercelConfigSource, 'application/json;charset=utf-8');
    setNoticeMessage('Saved vercel.json to your downloads. Place it in the root folder of your Vercel repository.');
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

  const filteredRegionalNodes = EPISODE_3_REGIONAL_NODES.filter(
    (node) => regionFilter === 'All' || node.category === regionFilter
  );
  const selectedRegionNode =
    filteredRegionalNodes.find((n) => n.id === activeRegionId) ??
    filteredRegionalNodes[0] ??
    EPISODE_3_REGIONAL_NODES[0];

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

      {/* Editorial Monograph Masthead */}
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
            <span className="text-[#14532D] font-medium">{EPISODE_3_META.episodeNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{EPISODE_3_META.eraRange}</span>
            <span aria-hidden="true">·</span>
            <span>Runtime 8:50</span>
          </div>
          <span>6 Archival Plates · Companion Monograph</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight text-[#181816] leading-[1.08] max-w-4xl text-balance">
          {EPISODE_3_META.title}
        </h1>

        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-3xl">
          {EPISODE_3_META.subtitle}
        </p>
      </section>

      {/* Alerts */}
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

      {/* SECTION 1: #screening — Documentary Screening Room & 1080p Export */}
      <section id="screening" className="scroll-mt-24 space-y-4">
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          {/* Mode bar if YouTube video is linked */}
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

          {/* 16:9 Cinema Stage */}
          {screeningSource === 'youtube' && savedYtId ? (
            <div className="aspect-video w-full bg-[#121312]">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${savedYtId}?rel=0&modestbranding=1`}
                title={EPISODE_3_META.title}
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
                  {EPISODE_3_META.seriesTitle} · {EPISODE_3_META.episodeNumber}
                </span>
                <span className="tabular-nums">
                  {activeAct.indexLabel} · {activeAct.eraLabel}
                </span>
              </div>

              {!isPlaying && currentTime === 0 && !isSynthesizingAll && !isExportingVideo && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <p className="font-mono text-xs tracking-widest uppercase text-[#E6B87A]">
                    {EPISODE_3_META.episodeNumber} · {EPISODE_3_META.eraRange}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl sm:text-4xl font-semibold text-white max-w-2xl text-balance leading-tight">
                    {EPISODE_3_META.title}
                  </h2>
                  <p className="mt-2.5 text-xs sm:text-sm text-white/80 max-w-lg">
                    {studioAudio
                      ? `Synced ${voiceName} Studio Voiceover ready (${formatTimecode(totalDuration)}).`
                      : 'Preview the 6-plate documentary timeline or render the Gemini Studio Voiceover below.'}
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
                      {activeAct.indexLabel} · {activeAct.eraLabel}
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

          {/* Timeline Scrubber & Transport Controls */}
          {screeningSource === 'interactive' && (
            <div className="px-6 py-4 border-t border-[#E2DFD7] bg-[#FAF9F7] space-y-3">
              <div>
                <input
                  type="range"
                  aria-label="Episode 03 timeline scrubber"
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
                      onClick={() => jumpToActAndScroll(idx, false)}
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
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                    className="p-2 rounded-lg text-[#57534E] hover:text-[#181816] hover:bg-[#EFECE5] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCaptions((p) => !p)}
                    aria-pressed={showCaptions}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                        className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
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

          {/* Studio Voiceover, 1080p Video Export & YouTube Embed Bar */}
          <div className="px-6 py-5 border-t border-[#E2DFD7] space-y-5 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSynthesizingAll || isExportingVideo}
                  onClick={() => void handleRenderFullVoiceover()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#181816] bg-white text-[#181816] text-xs font-medium hover:bg-[#FAF9F7] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSynthesizingAll ? (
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
                  onClick={() => setShowExportPanel((p) => !p)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Export YouTube Video (1080p)
                </button>

                <button
                  type="button"
                  onClick={() => setShowVoiceStudioDrawer((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4CFC4] bg-white text-[#57534E] text-xs font-medium hover:border-[#181816] hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                        'nigeria-1930-1945-episode-3-voiceover.wav'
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

            {/* Voiceover Synthesis Progress */}
            {isSynthesizingAll && synthProgress && (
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

            {/* Expandable 1080p YouTube Video Export Panel */}
            {showExportPanel && (
              <div
                ref={exportSectionRef}
                className="p-5 rounded-xl bg-[#FAF9F7] border border-[#D4CFC4] space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#181816]">
                      Export Episode 03 for YouTube (1920×1080)
                    </h3>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Renders 30 fps Ken Burns documentary video with archival title cards, optional burned-in subtitles, and synchronized audio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowExportPanel(false)}
                    aria-label="Close export panel"
                    className="p-1 text-[#57534E] hover:text-[#181816] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <span className="block text-xs font-medium text-[#181816] mb-2">
                      Length
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE5] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setExportScope('preview')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          exportScope === 'preview'
                            ? 'bg-white text-[#181816] shadow-xs'
                            : 'text-[#57534E] hover:text-[#181816]'
                        }`}
                      >
                        Prologue (~55s)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportScope('full')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          exportScope === 'full'
                            ? 'bg-white text-[#181816] shadow-xs'
                            : 'text-[#57534E] hover:text-[#181816]'
                        }`}
                      >
                        Full (8:50)
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[#181816] mb-2">
                      Narration Audio
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE5] rounded-lg">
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
                              ? 'bg-white text-[#181816] shadow-xs'
                              : 'text-[#57534E] hover:text-[#181816]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[#181816] mb-2">
                      Subtitles
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE5] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setBurnSubtitles(true)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          burnSubtitles
                            ? 'bg-white text-[#181816] shadow-xs'
                            : 'text-[#57534E] hover:text-[#181816]'
                        }`}
                      >
                        Burned In
                      </button>
                      <button
                        type="button"
                        onClick={() => setBurnSubtitles(false)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          !burnSubtitles
                            ? 'bg-white text-[#181816] shadow-xs'
                            : 'text-[#57534E] hover:text-[#181816]'
                        }`}
                      >
                        Clean Frame
                      </button>
                    </div>
                  </div>
                </div>

                {exportAudioMode === 'upload' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D4CFC4] bg-white text-xs font-medium text-[#181816] hover:border-[#181816] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadedAudioFile
                        ? uploadedAudioFile.name
                        : 'Select Narration File (.wav, .mp3)'}
                      <input
                        type="file"
                        accept="audio/*"
                        className="sr-only"
                        onChange={(e) => setUploadedAudioFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    {uploadedAudioFile && (
                      <span className="font-mono text-xs text-[#6B675E]">
                        {formatBytes(uploadedAudioFile.size)}
                      </span>
                    )}
                  </div>
                )}

                {isExportingVideo && exportProgress && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4 text-xs">
                      <span className="font-medium text-[#181816]">
                        {exportProgress.phase} · {exportProgress.detail}
                      </span>
                      <span className="font-mono tabular-nums text-[#14532D]">
                        {exportProgress.percent}%
                      </span>
                    </div>
                    <div className="h-2 bg-[#E2DFD7] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#14532D] transition-all duration-200"
                        style={{ width: `${exportProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#E2DFD7]">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
                    <button
                      type="button"
                      onClick={handleDownloadChapters}
                      className="hover:text-[#181816] underline underline-offset-4 cursor-pointer"
                    >
                      Download YouTube Chapters (.txt)
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleDownloadSrt}
                      className="hover:text-[#181816] underline underline-offset-4 cursor-pointer"
                    >
                      Download Subtitles (.srt)
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleDownloadVercelTts}
                      className="hover:text-[#181816] underline underline-offset-4 cursor-pointer"
                    >
                      Download api/tts.ts
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleDownloadVercelConfig}
                      className="hover:text-[#181816] underline underline-offset-4 cursor-pointer"
                    >
                      Download vercel.json
                    </button>
                  </div>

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
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4CFC4] bg-white text-xs font-medium text-[#181816] hover:border-[#181816] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Save Again
                      </button>
                    )}

                    {isExportingVideo ? (
                      <button
                        type="button"
                        onClick={() => abortControllerRef.current?.abort()}
                        className="px-4 py-2 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] cursor-pointer"
                      >
                        Cancel Render
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canRecordVideo || isSynthesizingAll}
                        onClick={() => void handleStartVideoExport()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] disabled:opacity-45 cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5" />
                        Render &amp; Download 1080p Video
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Expandable Voice & Phonetic Pronunciation Studio Drawer */}
            {showVoiceStudioDrawer && (
              <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#D4CFC4] space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#181816]">
                      Voiceover &amp; Nigerian Pronunciation Guide
                    </h3>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Phonetic spellings guide the AI narrator while on-screen captions and the monograph display standard historical spelling.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVoiceStudioDrawer(false)}
                    aria-label="Close voice settings"
                    className="p-1 text-[#57534E] hover:text-[#181816] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-3">
                    <label
                      htmlFor="mono-voice-select"
                      className="block text-xs font-medium text-[#181816] mb-1.5"
                    >
                      Narrator Voice
                    </label>
                    <select
                      id="mono-voice-select"
                      value={voiceName}
                      onChange={(e) => {
                        setVoiceName(e.target.value as PrebuiltVoice);
                        setStudioAudio(null);
                      }}
                      className="w-full px-3 py-2 text-xs text-[#181816] bg-white border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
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
                          className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
                      htmlFor="mono-direction-input"
                      className="block text-xs font-medium text-[#181816] mb-1.5"
                    >
                      Voiceover Direction
                    </label>
                    <input
                      id="mono-direction-input"
                      type="text"
                      value={direction}
                      onChange={(e) => {
                        setDirection(e.target.value);
                        setStudioAudio(null);
                      }}
                      className="w-full px-3 py-2 text-xs text-[#181816] bg-white border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
                    />
                  </div>
                </div>
                <p className="text-xs text-[#6B675E]">
                  {NARRATION_PACE_PRESETS[narrationPace].description} ({NARRATION_PACE_PRESETS[narrationPace].betweenActSec.toFixed(1)}s pause between acts). Re-render Studio Voiceover after changing pace.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pronunciations.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-lg bg-white border border-[#E2DFD7] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181816]">
                          {entry.displayTerm}
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(auditioningId) || isSynthesizingAll || isExportingVideo}
                          onClick={() => void handleAuditionClip(entry.id, entry.phoneticSpelling)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#D4CFC4] text-xs text-[#181816] hover:border-[#181816] disabled:opacity-40 cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          {auditioningId === entry.id ? 'Playing…' : 'Test'}
                        </button>
                      </div>
                      <input
                        type="text"
                        aria-label={`Phonetic spelling for ${entry.displayTerm}`}
                        value={entry.phoneticSpelling}
                        onChange={(e) => handleUpdatePronunciation(entry.id, e.target.value)}
                        className="w-full px-2 py-1 font-mono text-xs text-[#181816] bg-[#FAF9F7] border border-[#E2DFD7] rounded focus:outline-none focus:border-[#181816]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Plug in YouTube Video URL (matching Episode 1 & 2 on apbservices.org) */}
            <form
              onSubmit={handleSaveYoutubeEmbed}
              className="pt-4 border-t border-[#E2DFD7] space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <label
                  htmlFor="ep3-youtube-url"
                  className="text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0"
                >
                  Plug in Episode 03 YouTube URL (once uploaded):
                </label>
                <input
                  id="ep3-youtube-url"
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

      {/* SECTION 2: #chronicle — Archival Editorial Monograph & Full Script */}
      <section id="chronicle" className="scroll-mt-24 pt-10 border-t border-[#E2DFD7] space-y-10">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section I · Full Narrative Chronicle</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            The Six-Act Documentary Monograph
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Read the complete Episode 03 narration alongside its archival plates and curatorial margin notes, jump directly to any act in the screening room, or audition individual acts.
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
                {/* Main editorial reading column */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 font-mono text-xs text-[#6B675E] tabular-nums">
                      <span className="text-[#14532D] font-medium">{act.indexLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{act.eraLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {formatTimecode(act.startSec)} – {formatTimecode(act.endSec)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => jumpToActAndScroll(idx, true)}
                        className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Jump to Screening
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(auditioningId) || isSynthesizingAll || isExportingVideo}
                        onClick={() => void handleAuditionClip(act.id, act.phoneticText)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#181816] disabled:opacity-40 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {auditioningId === act.id ? 'Playing…' : 'Listen'}
                      </button>
                    </div>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181816]">
                    {act.title}
                  </h3>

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

                  {/* Collapsible phonetic TTS editor per act */}
                  <details className="pt-2">
                    <summary className="text-xs font-mono text-[#6B675E] hover:text-[#181816] cursor-pointer select-none">
                      Edit phonetic voiceover text for {act.indexLabel}
                    </summary>
                    <textarea
                      rows={5}
                      value={act.phoneticText}
                      onChange={(e) => handleUpdateActPhonetic(act.id, e.target.value)}
                      className="mt-2.5 w-full p-3.5 text-sm leading-relaxed text-[#181816] bg-white border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
                    />
                  </details>
                </div>

                {/* Right curatorial plate & margin note rail */}
                <aside className="lg:col-span-5 space-y-3">
                  <figure>
                    <div className="aspect-video rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#181816]">
                      <img
                        src={act.plateSrc}
                        alt={act.plateAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={
                          act.id === 'ep3-act4'
                            ? { transform: 'scale(1.1)' }
                            : undefined
                        }
                      />
                    </div>
                    <figcaption className="mt-2 text-xs font-serif italic text-[#6B675E]">
                      {act.plateCaption}
                    </figcaption>
                  </figure>

                  <div className="pt-3 border-t border-[#E2DFD7] space-y-1.5">
                    <div className="font-mono text-[11px] text-[#6B675E]">
                      Curatorial Note · {act.keyFigures.join(' · ')}
                    </div>
                    <p className="text-xs leading-relaxed text-[#57534E]">
                      {act.historicalNote}
                    </p>
                  </div>
                </aside>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: #geography — 1934–1945 Regional Press, Politics & Strike Network */}
      <section id="geography" className="scroll-mt-24 pt-10 border-t border-[#E2DFD7] space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs text-[#14532D]">Section II · National Geography</div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
              From Coastal Lagos to a Nationwide Network
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Between 1934 and 1945, provincial newspapers, Nigerian Youth Movement branches, and railway corridors connected Lagos with Ibadan, Warri, Onitsha, Port Harcourt, and Kano for the first time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg" role="group" aria-label="Filter regional centers">
            {(['All', 'Youth Politics', 'Press Network', 'Labor & Strike'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRegionFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    regionFilter === cat
                      ? 'bg-white text-[#181816] shadow-xs'
                      : 'text-[#57534E] hover:text-[#181816]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Interactive Archival Schematic Map */}
          <div className="lg:col-span-6 p-6 bg-[#F5F2EA] border-b lg:border-b-0 lg:border-r border-[#E2DFD7] flex flex-col justify-between">
            <div className="flex items-center justify-between font-mono text-xs text-[#6B675E] mb-4">
              <span>Press &amp; Railway Corridors (1937–1945)</span>
              <span>6 Key Centers</span>
            </div>

            <div className="relative aspect-[4/3] w-full">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full"
                role="img"
                aria-label="Schematic historical map of Nigeria press and railway strike cities"
              >
                {/* Stylized archival outline of Nigeria */}
                <path
                  d="M14,22 L38,14 L64,12 L88,20 L84,48 L74,64 L60,88 L44,90 L28,82 L14,76 L12,48 Z"
                  fill="#FAF9F7"
                  stroke="#C9C2B4"
                  strokeWidth="0.9"
                />
                {/* Niger & Benue schematic rivers */}
                <path
                  d="M14,44 Q34,54 48,60 Q48,74 44,88"
                  fill="none"
                  stroke="#D6CFC0"
                  strokeWidth="1.2"
                  strokeDasharray="2 1.5"
                />
                <path
                  d="M84,46 Q66,56 48,60"
                  fill="none"
                  stroke="#D6CFC0"
                  strokeWidth="1.2"
                  strokeDasharray="2 1.5"
                />
                {/* Rail & Press network links from Lagos */}
                {filteredRegionalNodes.map((node) => (
                  <line
                    key={`line-${node.id}`}
                    x1={20}
                    y1={75}
                    x2={node.mapX}
                    y2={node.mapY}
                    stroke={node.id === selectedRegionNode.id ? '#14532D' : '#A8A29E'}
                    strokeWidth={node.id === selectedRegionNode.id ? '1.1' : '0.6'}
                    strokeDasharray={node.category === 'Press Network' ? '2 1.5' : undefined}
                  />
                ))}
                {/* City nodes */}
                {filteredRegionalNodes.map((node) => {
                  const selected = node.id === selectedRegionNode.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setActiveRegionId(node.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.mapX}
                        cy={node.mapY}
                        r={selected ? 3.2 : 2.2}
                        fill={selected ? '#14532D' : '#181816'}
                      />
                      {selected && (
                        <circle
                          cx={node.mapX}
                          cy={node.mapY}
                          r={6}
                          fill="none"
                          stroke="#14532D"
                          strokeWidth="0.8"
                          opacity="0.55"
                        />
                      )}
                      <text
                        x={node.mapX + 3.8}
                        y={node.mapY + 1.2}
                        fontSize="3.4"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={selected ? '#14532D' : '#44403C'}
                        fontWeight={selected ? '600' : '400'}
                      >
                        {node.city}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="mt-3 text-xs font-serif italic text-[#6B675E]">
              Select any city on the map or ledger to inspect its role in the 1934–1945 movement.
            </p>
          </div>

          {/* Interactive City Ledger & Detail */}
          <div className="lg:col-span-6 flex flex-col divide-y divide-[#E2DFD7]">
            <div className="p-6 space-y-2.5 bg-[#FAF9F7]">
              <div className="flex items-center justify-between gap-3 font-mono text-xs text-[#6B675E]">
                <span className="text-[#14532D] font-medium">
                  {selectedRegionNode.city} · {selectedRegionNode.region}
                </span>
                <span>{selectedRegionNode.year}</span>
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#181816]">
                {selectedRegionNode.role}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {selectedRegionNode.detail}
              </p>
              <button
                type="button"
                onClick={() => jumpToActAndScroll(selectedRegionNode.actIndex, true)}
                className="inline-block pt-1 text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
              >
                Watch corresponding act in screening room →
              </button>
            </div>

            <div className="divide-y divide-[#E2DFD7]">
              {filteredRegionalNodes.map((node) => {
                const selected = node.id === selectedRegionNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveRegionId(node.id)}
                    className={`w-full text-left px-6 py-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      selected ? 'bg-[#F0FDF4]/60' : 'hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#181816]">{node.city}</div>
                      <div className="text-xs text-[#6B675E] truncate">{node.role}</div>
                    </div>
                    <span className="font-mono text-xs text-[#6B675E] whitespace-nowrap shrink-0">
                      {node.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: #dossier — Key Figures & 1934–1945 Chronology Ledger */}
      <section id="dossier" className="scroll-mt-24 pt-10 border-t border-[#E2DFD7] space-y-10">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section III · Archival Dossier</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            Key Figures &amp; Chronology (1934 – 1945)
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Biographical profiles of the journalists, scholars, and labor organizers who reshaped Nigerian nationalism, paired with the full decade ledger.
          </p>
        </div>

        {/* Key Figures Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {EPISODE_3_FIGURES.map((fig) => (
            <article
              key={fig.id}
              className="bg-white border border-[#E2DFD7] rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="font-mono text-xs text-[#6B675E]">{fig.institution}</div>
                <h3 className="font-serif text-xl font-semibold text-[#181816]">
                  {fig.name}
                </h3>
                <div className="text-xs text-[#57534E]">{fig.yearsOrRole}</div>
                <p className="text-sm text-[#44403C] leading-relaxed pt-1">
                  {fig.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  disabled={Boolean(auditioningId) || isSynthesizingAll || isExportingVideo}
                  onClick={() => void handleAuditionClip(fig.id, fig.phonetic)}
                  className="inline-flex items-center gap-1 font-mono text-[#6B675E] hover:text-[#181816] disabled:opacity-40 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {auditioningId === fig.id ? 'Playing…' : fig.phonetic}
                </button>
                <button
                  type="button"
                  onClick={() => jumpToActAndScroll(fig.actIndex, true)}
                  className="text-[#14532D] font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Watch Act
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Chronology Ledger Table */}
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold text-[#181816]">
              Episode 03 Documentary Chronology
            </h3>
            <span className="font-mono text-xs text-[#6B675E]">1934 – 1945</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DFD7] font-mono text-xs text-[#6B675E]">
                  <th className="py-3 px-6">Year</th>
                  <th className="py-3 px-4">Milestone</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-6">Historical Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7] text-sm">
                {EPISODE_3_CHRONOLOGY.map((row) => (
                  <tr
                    key={row.year + row.event}
                    onClick={() => jumpToActAndScroll(row.actIndex, true)}
                    className="hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#181816] whitespace-nowrap">
                      {row.year}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#181816]">
                      {row.event}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6B675E] whitespace-nowrap">
                      {row.location}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-[#57534E]">
                      {row.significance}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Closing Episode 04 Preview Banner */}
        <div className="p-6 sm:p-8 bg-[#181816] text-[#FAF9F7] rounded-xl flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs text-[#E6B87A]">Next in the Series · 1946 – 1953</div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold">
              Episode 04: The Richards &amp; Macpherson Constitutions
            </h3>
            <p className="text-sm text-white/75 leading-relaxed">
              How colonial governors attempted to contain rising postwar nationalism through constitutional revisions—and how regional politics took shape across North, West, and East.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSeriesHub}
            className="px-5 py-2.5 rounded-lg bg-[#FAF9F7] text-[#181816] text-xs font-semibold hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Return to Series Hub
          </button>
        </div>
      </section>
    </div>
  );
};
