export function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function wavBase64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const bytes = base64ToUint8Array(base64);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType || 'audio/wav' });
}

/**
 * Wraps headerless L16 PCM chunks (24kHz, mono, 16-bit LE) in a valid 44-byte RIFF WAV header.
 * Used ONLY for streamed PCM responses from generateContentStream.
 */
export function pcmChunksToWavBlob(
  chunks: Uint8Array[],
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Blob {
  const totalDataLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  // Ensure even byte count for 16-bit PCM alignment
  const alignedDataLength = totalDataLength - (totalDataLength % 2);
  const buffer = new ArrayBuffer(44 + alignedDataLength);
  const view = new DataView(buffer);

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + alignedDataLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, alignedDataLength, true);

  const outBytes = new Uint8Array(buffer, 44);
  let offset = 0;
  for (const chunk of chunks) {
    const remaining = alignedDataLength - offset;
    if (remaining <= 0) break;
    const toCopy = chunk.byteLength <= remaining ? chunk : chunk.subarray(0, remaining);
    outBytes.set(toCopy, offset);
    offset += toCopy.byteLength;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Extracts normalized waveform peak amplitudes and exact duration from a WAV Blob.
 * Parses standard 16-bit PCM RIFF WAV directly (zero AudioContext autoplay restrictions)
 * and falls back to AudioContext.decodeAudioData if non-standard headers are encountered.
 */
export async function analyzeWavBlob(
  blob: Blob,
  barCount = 128
): Promise<{ peaks: number[]; durationSec: number; sampleRate: number }> {
  const arrayBuffer = await blob.arrayBuffer();
  const parsed = parseRiffWavPcm(arrayBuffer);

  if (parsed) {
    const { samples, sampleRate } = parsed;
    const durationSec = samples.length / sampleRate;
    const peaks = computePeaksFromFloat32(samples, barCount);
    return { peaks, durationSec, sampleRate };
  }

  // Fallback via Web Audio decodeAudioData
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = decoded.getChannelData(0);
    return {
      peaks: computePeaksFromFloat32(channelData, barCount),
      durationSec: decoded.duration,
      sampleRate: decoded.sampleRate,
    };
  } finally {
    void ctx.close();
  }
}

function parseRiffWavPcm(
  buffer: ArrayBuffer
): { samples: Float32Array; sampleRate: number } | null {
  if (buffer.byteLength < 44) return null;
  const view = new DataView(buffer);

  const riff =
    String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  const wave =
    String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));

  if (riff !== 'RIFF' || wave !== 'WAVE') return null;

  let offset = 12;
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId = String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3)
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === 'fmt ') {
      audioFormat = view.getUint16(offset + 8, true);
      numChannels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
      bitsPerSample = view.getUint16(offset + 22, true);
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, buffer.byteLength - dataOffset);
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1 || bitsPerSample !== 16 || dataOffset < 0 || dataSize <= 0) {
    return null;
  }

  const totalFrames = Math.floor(dataSize / (2 * numChannels));
  const samples = new Float32Array(totalFrames);
  let bytePos = dataOffset;

  for (let i = 0; i < totalFrames; i += 1) {
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch += 1) {
      sum += view.getInt16(bytePos, true) / 32768;
      bytePos += 2;
    }
    samples[i] = sum / numChannels;
  }

  return { samples, sampleRate };
}

function computePeaksFromFloat32(samples: Float32Array, barCount: number): number[] {
  if (samples.length === 0) {
    return Array.from({ length: barCount }, () => 0.05);
  }
  const blockSize = Math.max(1, Math.floor(samples.length / barCount));
  const rawPeaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < barCount; i += 1) {
    const start = i * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let peak = 0;
    const step = Math.max(1, Math.floor((end - start) / 64));
    for (let j = start; j < end; j += step) {
      const abs = Math.abs(samples[j]);
      if (abs > peak) peak = abs;
    }
    rawPeaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return rawPeaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak)));
}

/**
 * Progressive Web Audio API player for raw 24kHz mono 16-bit LE PCM streams.
 */
export class StreamingPcmPlayer {
  private ctx: AudioContext;
  private gainNode: GainNode;
  private analyser: AnalyserNode;
  private nextStartTime = 0;
  private sampleRate: number;
  private leftoverByte: number | null = null;
  private chunks: Uint8Array[] = [];
  private activeSources = new Set<AudioBufferSourceNode>();
  private stopped = false;

  constructor(sampleRate = 24000, volume = 1) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.sampleRate = sampleRate;
    this.ctx = new AudioCtx({ sampleRate });
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = volume;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.72;

    this.gainNode.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  async ensureRunning(): Promise<void> {
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  setVolume(volume: number): void {
    this.gainNode.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.02);
  }

  enqueuePcmChunk(rawBytes: Uint8Array): number {
    if (this.stopped || rawBytes.byteLength === 0) return 0;

    let bytes = rawBytes;
    if (this.leftoverByte !== null) {
      const merged = new Uint8Array(rawBytes.byteLength + 1);
      merged[0] = this.leftoverByte;
      merged.set(rawBytes, 1);
      bytes = merged;
      this.leftoverByte = null;
    }

    if (bytes.byteLength % 2 === 1) {
      this.leftoverByte = bytes[bytes.byteLength - 1];
      bytes = bytes.subarray(0, bytes.byteLength - 1);
    }

    if (bytes.byteLength === 0) return 0;

    // Store copy for final WAV assembly
    const storedCopy = new Uint8Array(bytes.byteLength);
    storedCopy.set(bytes);
    this.chunks.push(storedCopy);

    const sampleCount = bytes.byteLength / 2;
    const floatSamples = new Float32Array(sampleCount);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let peak = 0;

    for (let i = 0; i < sampleCount; i += 1) {
      const val = view.getInt16(i * 2, true) / 32768;
      floatSamples[i] = val;
      const abs = Math.abs(val);
      if (abs > peak) peak = abs;
    }

    const audioBuffer = this.ctx.createBuffer(1, sampleCount, this.sampleRate);
    audioBuffer.copyToChannel(floatSamples, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.gainNode);

    const now = this.ctx.currentTime;
    if (this.nextStartTime < now + 0.02) {
      this.nextStartTime = now + 0.04;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
    };

    return peak;
  }

  getLiveLevels(barCount = 48): number[] {
    const freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(freqData);
    const step = Math.max(1, Math.floor(freqData.length / barCount));
    const levels: number[] = [];
    for (let i = 0; i < barCount; i += 1) {
      const val = freqData[Math.min(freqData.length - 1, i * step)];
      const normalized = Math.min(1, Math.abs(val - 128) / 88);
      levels.push(Math.max(0.06, normalized));
    }
    return levels;
  }

  getRemainingPlaybackMs(): number {
    return Math.max(0, (this.nextStartTime - this.ctx.currentTime) * 1000);
  }

  getCollectedChunks(): Uint8Array[] {
    return this.chunks;
  }

  async stop(): Promise<void> {
    this.stopped = true;
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        // Ignore already-ended nodes
      }
    }
    this.activeSources.clear();
    if (this.ctx.state !== 'closed') {
      await this.ctx.close();
    }
  }
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Math.max(1, Math.round((words / 150) * 60));
}

export function triggerWavDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.wav') ? filename : `${filename}.wav`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
