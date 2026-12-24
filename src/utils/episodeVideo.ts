import { EPISODE_3_META, EpisodeAct } from '../data/episode3';
import { PrebuiltVoice, TtsModel } from '../types/studio';

export interface ActTiming {
  actId: string;
  startSec: number;
  durationSec: number;
}

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface SynthesizedEpisodeAudio {
  wavBlob: Blob;
  totalDurationSec: number;
  actTimings: ActTiming[];
  sampleRate: number;
}

export interface VideoExportResult {
  blob: Blob;
  filename: string;
  durationSec: number;
  hasAudio: boolean;
  mimeType: string;
}

const actWavCache = new Map<string, ArrayBuffer>();

export async function fetchActWavArrayBuffer(params: {
  text: string;
  voiceName: PrebuiltVoice;
  style?: string;
  model?: TtsModel;
  signal?: AbortSignal;
}): Promise<ArrayBuffer> {
  const model = params.model ?? 'gemini-3.8-flash-lite-tts';
  const style = params.style?.trim() || EPISODE_3_META.defaultDirection;
  const cacheKey = `${model}::${params.voiceName}::${style}::${params.text}`;
  const cached = actWavCache.get(cacheKey);
  if (cached) {
    return cached.slice(0);
  }

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      voiceName: params.voiceName,
      style,
      model,
    }),
    signal: params.signal,
  });

  const contentType = res.headers.get('content-type') ?? '';
  if (!res.ok) {
    let errText = `Voiceover request failed (HTTP ${res.status}).`;
    if (contentType.includes('application/json')) {
      try {
        const json = (await res.json()) as { error?: string };
        if (json.error) errText = json.error;
      } catch {
        // Keep HTTP fallback message
      }
    }
    throw new Error(errText);
  }

  if (contentType.includes('text/html') || contentType.includes('application/json')) {
    throw new Error('Voiceover service did not return binary audio. Please try again.');
  }

  const buf = await res.arrayBuffer();
  if (buf.byteLength < 64) {
    throw new Error('Received an empty voiceover clip from the server.');
  }

  actWavCache.set(cacheKey, buf.slice(0));
  return buf;
}

function encodeFloat32ToMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function synthesizeEpisodeVoiceover(params: {
  acts: EpisodeAct[];
  voiceName: PrebuiltVoice;
  style?: string;
  model?: TtsModel;
  signal?: AbortSignal;
  onStep?: (step: { current: number; total: number; label: string }) => void;
}): Promise<SynthesizedEpisodeAudio> {
  const { acts, voiceName, style, model, signal, onStep } = params;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  const targetSampleRate = 24000;
  const ctx = new AudioCtx({ sampleRate: targetSampleRate });

  try {
    const decodedActs: Float32Array[] = [];
    const sampleRates: number[] = [];

    for (let i = 0; i < acts.length; i += 1) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const act = acts[i];
      onStep?.({
        current: i + 1,
        total: acts.length,
        label: `Synthesizing ${act.indexLabel}: ${act.shortTitle} (${i + 1} of ${acts.length})`,
      });

      const rawWav = await fetchActWavArrayBuffer({
        text: act.phoneticText,
        voiceName,
        style,
        model,
        signal,
      });

      const audioBuffer = await ctx.decodeAudioData(rawWav.slice(0));
      sampleRates.push(audioBuffer.sampleRate);
      decodedActs.push(new Float32Array(audioBuffer.getChannelData(0)));
    }

    const effectiveRate = sampleRates[0] || targetSampleRate;
    const pauseSamples = Math.round(effectiveRate * 0.9);
    const tailSamples = Math.round(effectiveRate * 1.4);

    let totalSamples = 0;
    const actTimings: ActTiming[] = [];

    for (let i = 0; i < decodedActs.length; i += 1) {
      const startSec = totalSamples / effectiveRate;
      const clipLen = decodedActs[i].length;
      const gapLen = i < decodedActs.length - 1 ? pauseSamples : tailSamples;
      actTimings.push({
        actId: acts[i].id,
        startSec,
        durationSec: (clipLen + gapLen) / effectiveRate,
      });
      totalSamples += clipLen + gapLen;
    }

    const merged = new Float32Array(totalSamples);
    let cursor = 0;
    for (let i = 0; i < decodedActs.length; i += 1) {
      merged.set(decodedActs[i], cursor);
      cursor += decodedActs[i].length;
      cursor += i < decodedActs.length - 1 ? pauseSamples : tailSamples;
    }

    const wavBlob = encodeFloat32ToMonoWav(merged, effectiveRate);

    return {
      wavBlob,
      totalDurationSec: totalSamples / effectiveRate,
      actTimings,
      sampleRate: effectiveRate,
    };
  } finally {
    await ctx.close();
  }
}

export function getDefaultActTimings(acts: EpisodeAct[]): ActTiming[] {
  let cursor = 0;
  return acts.map((act) => {
    const dur = Math.max(8, act.endSec - act.startSec);
    const timing: ActTiming = { actId: act.id, startSec: cursor, durationSec: dur };
    cursor += dur;
    return timing;
  });
}

/**
 * Splits an act's display text into readable 1–2 line subtitle captions timed proportionally.
 */
export function buildActCaptions(
  displayText: string,
  actStartSec: number,
  actDurationSec: number
): CaptionCue[] {
  const sentences = displayText
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?—])\s+/)
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= 105) {
      chunks.push(sentence);
    } else {
      const words = sentence.split(' ');
      let current = '';
      for (const word of words) {
        if ((current + ' ' + word).trim().length > 96 && current.length > 0) {
          chunks.push(current.trim());
          current = word;
        } else {
          current = `${current} ${word}`.trim();
        }
      }
      if (current.trim()) chunks.push(current.trim());
    }
  }

  if (chunks.length === 0) return [];
  const totalChars = chunks.reduce((sum, c) => sum + c.length, 0);
  const usableDuration = Math.max(1, actDurationSec - 0.8);
  let cursor = actStartSec + 0.25;

  return chunks.map((chunk) => {
    const share = (chunk.length / Math.max(1, totalChars)) * usableDuration;
    const cue: CaptionCue = {
      startSec: cursor,
      endSec: cursor + Math.max(1.2, share),
      text: chunk,
    };
    cursor = cue.endSec;
    return cue;
  });
}

function formatSrtTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const millis = Math.floor((safe % 1) * 1000);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

function formatChapterStamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function buildYouTubeSrt(acts: EpisodeAct[], timings?: ActTiming[]): string {
  const resolved = timings && timings.length === acts.length ? timings : getDefaultActTimings(acts);
  const lines: string[] = [];
  let cueIndex = 1;

  acts.forEach((act, idx) => {
    const timing = resolved[idx];
    const cues = buildActCaptions(act.displayText, timing.startSec, timing.durationSec);
    for (const cue of cues) {
      lines.push(
        `${cueIndex}\n${formatSrtTime(cue.startSec)} --> ${formatSrtTime(cue.endSec)}\n${cue.text}\n`
      );
      cueIndex += 1;
    }
  });

  return lines.join('\n');
}

export function buildYouTubeChaptersTxt(acts: EpisodeAct[], timings?: ActTiming[]): string {
  const resolved = timings && timings.length === acts.length ? timings : getDefaultActTimings(acts);
  const chapterLines = acts.map((act, idx) => {
    const stamp = formatChapterStamp(resolved[idx].startSec);
    return `${stamp} ${act.indexLabel}: ${act.title}`;
  });

  return [
    `${EPISODE_3_META.seriesTitle} — ${EPISODE_3_META.episodeNumber}: ${EPISODE_3_META.title} (${EPISODE_3_META.eraRange})`,
    '',
    EPISODE_3_META.subtitle,
    '',
    'CHAPTERS',
    ...chapterLines,
    '',
    `NEXT IN SERIES: ${EPISODE_3_META.nextEpisodeTeaser}`,
  ].join('\n');
}

export function triggerTextDownload(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function pickSupportedVideoCodec(withAudio: boolean): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = withAudio
    ? [
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load archival plate: ${src}`));
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPlateWithKenBurns(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  act: EpisodeAct,
  actProgress: number,
  width: number,
  height: number,
  alpha: number
) {
  const t = Math.max(0, Math.min(1, actProgress));
  const kb = act.kenBurns;
  const scale = kb.fromScale + (kb.toScale - kb.fromScale) * t;
  const panX = ((kb.fromX + (kb.toX - kb.fromX) * t) / 100) * width;
  const panY = ((kb.fromY + (kb.toY - kb.fromY) * t) / 100) * height;

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = width / height;

  let drawW = width;
  let drawH = height;
  if (imgRatio > canvasRatio) {
    drawH = height * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = width * scale;
    drawH = drawW / imgRatio;
  }

  const dx = (width - drawW) / 2 + panX;
  const dy = (height - drawH) / 2 + panY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

export async function exportEpisodeVideo1080p(params: {
  acts: EpisodeAct[];
  scope: 'preview' | 'full';
  audioMode: 'studio' | 'upload' | 'silent';
  voiceName: PrebuiltVoice;
  style?: string;
  model?: TtsModel;
  uploadedAudioFile?: File | null;
  burnSubtitles: boolean;
  existingStudioAudio?: SynthesizedEpisodeAudio | null;
  signal: AbortSignal;
  onProgress: (state: { phase: string; percent: number; detail: string }) => void;
}): Promise<VideoExportResult> {
  const {
    acts,
    scope,
    audioMode,
    voiceName,
    style,
    model,
    uploadedAudioFile,
    burnSubtitles,
    existingStudioAudio,
    signal,
    onProgress,
  } = params;

  const targetActs = scope === 'preview' ? acts.slice(0, 1) : acts;
  const hasAudio = audioMode === 'studio' || (audioMode === 'upload' && Boolean(uploadedAudioFile));
  const codec = pickSupportedVideoCodec(hasAudio);

  if (!codec) {
    throw new Error('Your browser does not support HTML5 MediaRecorder video export.');
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  onProgress({
    phase: 'Preparing plates',
    percent: 4,
    detail: `Loading ${targetActs.length} archival documentary plates…`,
  });

  const plates = await Promise.all(targetActs.map((act) => loadImage(act.plateSrc)));
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

  // Prepare audio buffer and act timings
  let audioBufferToPlay: AudioBuffer | null = null;
  let actTimings: ActTiming[] = getDefaultActTimings(targetActs);
  let totalDurationSec = actTimings.reduce((sum, a) => sum + a.durationSec, 0);

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  let playbackCtx: AudioContext | null = null;

  try {
    if (audioMode === 'studio') {
      let studioAudio =
        existingStudioAudio && existingStudioAudio.actTimings.length === targetActs.length
          ? existingStudioAudio
          : null;

      if (!studioAudio) {
        studioAudio = await synthesizeEpisodeVoiceover({
          acts: targetActs,
          voiceName,
          style,
          model,
          signal,
          onStep: ({ current, total, label }) => {
            onProgress({
              phase: 'Synthesizing Studio Voiceover',
              percent: Math.round(8 + (current / total) * 28),
              detail: label,
            });
          },
        });
      }

      actTimings = studioAudio.actTimings;
      totalDurationSec = studioAudio.totalDurationSec;

      playbackCtx = new AudioCtx({ sampleRate: studioAudio.sampleRate });
      const wavBuf = await studioAudio.wavBlob.arrayBuffer();
      audioBufferToPlay = await playbackCtx.decodeAudioData(wavBuf.slice(0));
    } else if (audioMode === 'upload' && uploadedAudioFile) {
      onProgress({
        phase: 'Decoding audio',
        percent: 20,
        detail: `Decoding ${uploadedAudioFile.name}…`,
      });
      playbackCtx = new AudioCtx();
      const fileBuf = await uploadedAudioFile.arrayBuffer();
      audioBufferToPlay = await playbackCtx.decodeAudioData(fileBuf.slice(0));
      totalDurationSec = audioBufferToPlay.duration;

      // Proportionally map act timings to the uploaded audio duration
      const baseTimings = getDefaultActTimings(targetActs);
      const baseTotal = baseTimings.reduce((sum, t) => sum + t.durationSec, 0);
      let cursor = 0;
      actTimings = baseTimings.map((t) => {
        const dur = (t.durationSec / Math.max(1, baseTotal)) * totalDurationSec;
        const item = { actId: t.actId, startSec: cursor, durationSec: dur };
        cursor += dur;
        return item;
      });
    }

    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

    // Precompute subtitle cues for all target acts
    const allCues: CaptionCue[] = [];
    targetActs.forEach((act, idx) => {
      const timing = actTimings[idx];
      allCues.push(...buildActCaptions(act.displayText, timing.startSec, timing.durationSec));
    });

    const width = 1920;
    const height = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas for 1080p video rendering.');
    }

    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream();
    canvasStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));

    let audioSource: AudioBufferSourceNode | null = null;
    if (playbackCtx && audioBufferToPlay) {
      if (playbackCtx.state === 'suspended') {
        await playbackCtx.resume();
      }
      const dest = playbackCtx.createMediaStreamDestination();
      audioSource = playbackCtx.createBufferSource();
      audioSource.buffer = audioBufferToPlay;
      audioSource.connect(dest);
      dest.stream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));
    }

    const recordedChunks: Blob[] = [];
    const recorder = new MediaRecorder(combinedStream, {
      mimeType: codec.mimeType,
      videoBitsPerSecond: 6_000_000,
      ...(hasAudio ? { audioBitsPerSecond: 128_000 } : {}),
    });

    const recordingDone = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
      };
      recorder.onerror = () => reject(new Error('MediaRecorder failed during 1080p export.'));
      recorder.onstop = () => {
        resolve(new Blob(recordedChunks, { type: codec.mimeType }));
      };
    });

    const drawFrame = (elapsedSec: number) => {
      ctx.fillStyle = '#0D0E0D';
      ctx.fillRect(0, 0, width, height);

      // Determine active act index
      let actIdx = targetActs.length - 1;
      for (let i = 0; i < actTimings.length; i += 1) {
        if (elapsedSec < actTimings[i].startSec + actTimings[i].durationSec) {
          actIdx = i;
          break;
        }
      }

      const activeAct = targetActs[actIdx];
      const activeTiming = actTimings[actIdx];
      const localSec = Math.max(0, elapsedSec - activeTiming.startSec);
      const actProgress = Math.min(1, localSec / Math.max(0.1, activeTiming.durationSec));

      // Draw active archival plate with Ken Burns motion
      drawPlateWithKenBurns(ctx, plates[actIdx], activeAct, actProgress, width, height, 1);

      // Smooth 0.9s crossfade from previous act at act boundaries
      if (actIdx > 0 && localSec < 0.9) {
        const prevAlpha = 1 - localSec / 0.9;
        drawPlateWithKenBurns(ctx, plates[actIdx - 1], targetActs[actIdx - 1], 1, width, height, prevAlpha);
      }

      // Archival vignette & bottom contrast scrim
      const scrim = ctx.createLinearGradient(0, height * 0.42, 0, height);
      scrim.addColorStop(0, 'rgba(12, 13, 12, 0)');
      scrim.addColorStop(0.65, 'rgba(12, 13, 12, 0.48)');
      scrim.addColorStop(1, 'rgba(12, 13, 12, 0.86)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      const topScrim = ctx.createLinearGradient(0, 0, 0, 180);
      topScrim.addColorStop(0, 'rgba(12, 13, 12, 0.62)');
      topScrim.addColorStop(1, 'rgba(12, 13, 12, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, width, 180);

      // Subtle documentary header strip
      ctx.fillStyle = 'rgba(250, 249, 247, 0.78)';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${EPISODE_3_META.seriesTitle.toUpperCase()}  ·  ${EPISODE_3_META.episodeNumber.toUpperCase()}`,
        84,
        70
      );
      ctx.textAlign = 'right';
      ctx.fillText(`${activeAct.indexLabel.toUpperCase()}  ·  ${activeAct.eraLabel}`, width - 84, 70);

      // Opening Episode Title Slate (first 5.2 seconds)
      if (elapsedSec < 5.2) {
        const fadeIn = Math.min(1, elapsedSec / 0.8);
        const fadeOut = elapsedSec > 4.2 ? Math.max(0, 1 - (elapsedSec - 4.2) / 1.0) : 1;
        const alpha = fadeIn * fadeOut;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(12, 13, 12, 0.56)';
        ctx.fillRect(0, 0, width, height);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#E6B87A';
        ctx.font = '500 26px "IBM Plex Mono", monospace';
        ctx.fillText(
          `${EPISODE_3_META.episodeNumber.toUpperCase()}  ·  ${EPISODE_3_META.eraRange}`,
          width / 2,
          height / 2 - 74
        );

        ctx.fillStyle = '#FAF9F7';
        ctx.font = '700 66px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Youth Movements & The Demand', width / 2, height / 2 + 6);
        ctx.fillText('for Independence', width / 2, height / 2 + 82);
        ctx.restore();
      } else if (localSec < 6.2) {
        // Act entry lower-third title card
        const fadeIn = Math.min(1, localSec / 0.5);
        const fadeOut = localSec > 5.3 ? Math.max(0, 1 - (localSec - 5.3) / 0.9) : 1;
        ctx.save();
        ctx.globalAlpha = fadeIn * fadeOut;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#E6B87A';
        ctx.font = '500 22px "IBM Plex Mono", monospace';
        ctx.fillText(
          `${activeAct.indexLabel.toUpperCase()}  ·  ${activeAct.eraLabel}`,
          84,
          burnSubtitles ? height - 248 : height - 150
        );
        ctx.fillStyle = '#FAF9F7';
        ctx.font = '600 44px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          activeAct.title,
          84,
          burnSubtitles ? height - 194 : height - 96
        );
        ctx.restore();
      }

      // Closing Next-Episode slate during last 4.5s of full render
      if (scope === 'full' && totalDurationSec - elapsedSec < 4.5) {
        const alpha = Math.min(1, (4.5 - (totalDurationSec - elapsedSec)) / 0.8);
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = 'rgba(12, 13, 12, 0.72)';
        ctx.fillRect(0, 0, width, height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#E6B87A';
        ctx.font = '500 24px "IBM Plex Mono", monospace';
        ctx.fillText('NEXT IN SERIES', width / 2, height / 2 - 44);
        ctx.fillStyle = '#FAF9F7';
        ctx.font = '600 46px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Episode 04: The Richards & Macpherson Constitutions', width / 2, height / 2 + 22);
        ctx.fillStyle = 'rgba(250, 249, 247, 0.76)';
        ctx.font = '400 26px "DM Sans", sans-serif';
        ctx.fillText('1946 – 1953  ·  Regional Politics & Constitutional Change', width / 2, height / 2 + 76);
        ctx.restore();
      }

      // Optional burned-in documentary captions
      if (burnSubtitles && elapsedSec >= 4.4) {
        const activeCue = allCues.find(
          (c) => elapsedSec >= c.startSec && elapsedSec <= c.endSec
        );
        if (activeCue) {
          ctx.save();
          ctx.font = '500 34px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          const lines = wrapCanvasText(ctx, activeCue.text, width - 280).slice(0, 2);
          const lineHeight = 46;
          const boxH = lines.length * lineHeight + 28;
          const boxY = height - boxH - 46;

          let maxLineW = 0;
          for (const line of lines) {
            maxLineW = Math.max(maxLineW, ctx.measureText(line).width);
          }
          const boxW = Math.min(width - 180, maxLineW + 64);
          const boxX = (width - boxW) / 2;

          ctx.fillStyle = 'rgba(12, 13, 12, 0.76)';
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 10);
          ctx.fill();

          ctx.fillStyle = '#FAF9F7';
          lines.forEach((line, idx) => {
            ctx.fillText(line, width / 2, boxY + 46 + idx * lineHeight);
          });
          ctx.restore();
        }
      }

      // Subtle hairline progress bar at bottom edge
      const progressRatio = Math.max(0, Math.min(1, elapsedSec / Math.max(0.1, totalDurationSec)));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(0, height - 5, width, 5);
      ctx.fillStyle = '#E54826';
      ctx.fillRect(0, height - 5, width * progressRatio, 5);
    };

    // Draw initial frame before starting MediaRecorder
    drawFrame(0);
    recorder.start(250);

    const audioStartTime = playbackCtx ? playbackCtx.currentTime + 0.05 : 0;
    const wallStartTime = performance.now();
    if (audioSource) {
      audioSource.start(audioStartTime);
    }

    let lastProgressReport = 0;

    await new Promise<void>((resolve, reject) => {
      let rafId = 0;

      const finish = (aborted: boolean) => {
        cancelAnimationFrame(rafId);
        if (audioSource) {
          try {
            audioSource.stop();
          } catch {
            // Already ended
          }
        }
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        combinedStream.getTracks().forEach((t) => t.stop());
        if (aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
        } else {
          resolve();
        }
      };

      const onAbort = () => finish(true);
      signal.addEventListener('abort', onAbort, { once: true });

      const loop = () => {
        if (signal.aborted) {
          finish(true);
          return;
        }

        const elapsedSec =
          playbackCtx && audioSource
            ? Math.max(0, playbackCtx.currentTime - audioStartTime)
            : (performance.now() - wallStartTime) / 1000;

        drawFrame(Math.min(elapsedSec, totalDurationSec));

        const now = performance.now();
        if (now - lastProgressReport > 250) {
          lastProgressReport = now;
          const pct = Math.min(99, Math.round(38 + (elapsedSec / Math.max(1, totalDurationSec)) * 61));
          onProgress({
            phase: 'Recording 1080p YouTube Video',
            percent: pct,
            detail: `${formatChapterStamp(elapsedSec)} / ${formatChapterStamp(totalDurationSec)} recorded at 1920×1080`,
          });
        }

        if (elapsedSec >= totalDurationSec) {
          signal.removeEventListener('abort', onAbort);
          finish(false);
          return;
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    });

    const videoBlob = await recordingDone;
    onProgress({
      phase: 'Export Complete',
      percent: 100,
      detail: '1080p video ready for download.',
    });

    const filename = `nigeria-1930-1945-episode-3-${
      scope === 'preview' ? 'prologue-preview' : 'full-1080p'
    }.${codec.ext}`;

    return {
      blob: videoBlob,
      filename,
      durationSec: totalDurationSec,
      hasAudio,
      mimeType: codec.mimeType,
    };
  } finally {
    if (playbackCtx && playbackCtx.state !== 'closed') {
      await playbackCtx.close();
    }
  }
}
