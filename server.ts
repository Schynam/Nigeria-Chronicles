import 'dotenv/config';
import express, { Request, Response } from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const;
type PrebuiltVoice = (typeof ALLOWED_VOICES)[number];

const ALLOWED_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
] as const;
type TtsModel = (typeof ALLOWED_MODELS)[number];

const MAX_SCRIPT_LENGTH = 6000;
const MAX_STYLE_LENGTH = 500;
const MAX_TURNS = 40;
const DEFAULT_DOCUMENTARY_STYLE =
  'Speak slowly and deliberately in a calm, unhurried historical documentary cadence. Pause noticeably after every comma, dash, sentence, and paragraph break. Warm authoritative gravitas.';

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function isAllowedVoice(value: unknown): value is PrebuiltVoice {
  return typeof value === 'string' && (ALLOWED_VOICES as readonly string[]).includes(value);
}

function isAllowedModel(value: unknown): value is TtsModel {
  return typeof value === 'string' && (ALLOWED_MODELS as readonly string[]).includes(value);
}

interface ParsedApiError {
  status: number;
  message: string;
}

function isDailyQuotaError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    raw.includes('perday') ||
    raw.includes('per day') ||
    raw.includes('generate_content_free_tier_requests')
  );
}

function getFallbackTtsModel(model: TtsModel): TtsModel {
  return model === 'gemini-3.8-flash-lite-tts'
    ? 'gemini-3.8-flash-tts'
    : 'gemini-3.8-flash-lite-tts';
}

function parseGeminiError(err: unknown): ParsedApiError {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch =
    (typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined);

  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || statusMatch === 403) {
    return {
      status: 403,
      message: 'API access was denied. Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || statusMatch === 429) {
    if (isDailyQuotaError(err)) {
      return {
        status: 429,
        message:
          'Free-tier daily TTS request limit reached for this API key. Select a billing-enabled API key in Settings > Secrets for higher limits, or try again after the daily quota resets.',
      };
    }
    return {
      status: 429,
      message: 'Rate limit reached. Wait a moment and try again, or verify your API billing tier in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || statusMatch === 404) {
    return {
      status: 404,
      message: 'The requested speech model was not found or is currently unavailable.',
    };
  }
  if (lower.includes('invalid_argument') || statusMatch === 400) {
    return {
      status: 400,
      message: rawMessage || 'The speech request parameters were rejected by the API.',
    };
  }

  return {
    status: statusMatch && statusMatch >= 400 && statusMatch < 600 ? statusMatch : 500,
    message: rawMessage || 'An unexpected error occurred while generating speech.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (isDailyQuotaError(err)) {
        throw err;
      }
      const parsed = parseGeminiError(err);
      const retryable = parsed.status >= 500 || parsed.status === 429;
      if (!retryable || attempt >= maxRetries) {
        throw err;
      }
      attempt += 1;
      const baseDelay = parsed.status === 429 ? 1400 : 500;
      const delayMs = baseDelay * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function generateSingleAudioWithFallback(payload: ValidatedSinglePayload) {
  const callModel = (model: TtsModel) =>
    withRetry(() =>
      ttsAi.models.generateContent({
        model,
        contents: buildSingleParts(payload),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: payload.voiceName },
            },
          },
        },
      })
    );

  try {
    const response = await callModel(payload.model);
    return { response, usedModel: payload.model };
  } catch (err) {
    const parsed = parseGeminiError(err);
    if (parsed.status === 429) {
      const fallbackModel = getFallbackTtsModel(payload.model);
      const response = await callModel(fallbackModel);
      return { response, usedModel: fallbackModel };
    }
    throw err;
  }
}

interface SingleSpeechRequest {
  text?: unknown;
  voiceName?: unknown;
  style?: unknown;
  model?: unknown;
}

interface DialogueSpeaker {
  name: string;
  voiceName: PrebuiltVoice;
  style?: string;
}

interface DialogueTurn {
  speaker: string;
  text: string;
  style?: string;
}

interface ValidatedSinglePayload {
  text: string;
  voiceName: PrebuiltVoice;
  style?: string;
  model: TtsModel;
}

function validateSinglePayload(body: SingleSpeechRequest): { data?: ValidatedSinglePayload; error?: string } {
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return { error: 'Please enter text to synthesize.' };
  }
  if (text.length > MAX_SCRIPT_LENGTH) {
    return { error: `Script exceeds the ${MAX_SCRIPT_LENGTH} character limit.` };
  }

  const voiceName = isAllowedVoice(body.voiceName) ? body.voiceName : 'Kore';
  const model: TtsModel = isAllowedModel(body.model) ? body.model : 'gemini-3.8-flash-lite-tts';
  const rawStyle = typeof body.style === 'string' ? body.style.trim() : '';
  if (rawStyle.length > MAX_STYLE_LENGTH) {
    return { error: `Voice style direction exceeds ${MAX_STYLE_LENGTH} characters.` };
  }

  return {
    data: {
      text,
      voiceName,
      style: rawStyle || undefined,
      model,
    },
  };
}

interface ValidatedDialoguePayload {
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
}

function validateDialoguePayload(body: Record<string, unknown>): { data?: ValidatedDialoguePayload; error?: string } {
  if (!Array.isArray(body.speakers) || body.speakers.length !== 2) {
    return { error: 'Dialogue mode requires exactly 2 configured speakers.' };
  }

  const parsedSpeakers: DialogueSpeaker[] = [];
  for (const raw of body.speakers) {
    if (!raw || typeof raw !== 'object') {
      return { error: 'Invalid speaker configuration.' };
    }
    const candidate = raw as Record<string, unknown>;
    const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
    if (!name || name.length > 40) {
      return { error: 'Each speaker must have a name between 1 and 40 characters.' };
    }
    if (!isAllowedVoice(candidate.voiceName)) {
      return { error: `Unsupported voice selection for speaker "${name}".` };
    }
    const style = typeof candidate.style === 'string' ? candidate.style.trim() : '';
    if (style.length > MAX_STYLE_LENGTH) {
      return { error: `Style direction for "${name}" exceeds ${MAX_STYLE_LENGTH} characters.` };
    }
    parsedSpeakers.push({ name, voiceName: candidate.voiceName, style: style || undefined });
  }

  if (parsedSpeakers[0].name.toLowerCase() === parsedSpeakers[1].name.toLowerCase()) {
    return { error: 'Speakers must have distinct names.' };
  }

  if (!Array.isArray(body.turns) || body.turns.length === 0) {
    return { error: 'Please add at least one dialogue line.' };
  }
  if (body.turns.length > MAX_TURNS) {
    return { error: `Dialogue scripts are limited to ${MAX_TURNS} turns per render.` };
  }

  const validSpeakerNames = new Set(parsedSpeakers.map((s) => s.name));
  const parsedTurns: DialogueTurn[] = [];
  let totalChars = 0;

  for (const rawTurn of body.turns) {
    if (!rawTurn || typeof rawTurn !== 'object') {
      continue;
    }
    const t = rawTurn as Record<string, unknown>;
    const speaker = typeof t.speaker === 'string' ? t.speaker.trim() : '';
    const text = typeof t.text === 'string' ? t.text.trim() : '';
    const style = typeof t.style === 'string' ? t.style.trim() : '';

    if (!text) continue;
    if (!validSpeakerNames.has(speaker)) {
      return { error: `Dialogue turn references unknown speaker "${speaker}".` };
    }
    totalChars += text.length;
    parsedTurns.push({ speaker, text, style: style || undefined });
  }

  if (parsedTurns.length === 0) {
    return { error: 'Please write text for at least one dialogue line.' };
  }
  if (totalChars > MAX_SCRIPT_LENGTH) {
    return { error: `Combined dialogue script exceeds ${MAX_SCRIPT_LENGTH} characters.` };
  }

  return {
    data: {
      speakers: [parsedSpeakers[0], parsedSpeakers[1]],
      turns: parsedTurns,
    },
  };
}

function buildSingleParts(payload: ValidatedSinglePayload) {
  return [
    {
      role: 'user',
      parts: [
        payload.style
          ? {
              text: payload.text,
              speechMetadata: { style: payload.style },
            }
          : {
              text: payload.text,
            },
      ],
    },
  ];
}

function buildDialogueParts(payload: ValidatedDialoguePayload) {
  const speakerStyleMap = new Map(payload.speakers.map((s) => [s.name, s.style]));
  return [
    {
      role: 'user',
      parts: payload.turns.map((turn) => {
        const effectiveStyle = turn.style || speakerStyleMap.get(turn.speaker);
        return {
          text: `${turn.speaker}: ${turn.text}`,
          speechMetadata: {
            speaker: turn.speaker,
            ...(effectiveStyle ? { style: effectiveStyle } : {}),
          },
        };
      }),
    },
  ];
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Binary WAV TTS endpoint for documentary multi-act voiceover stitching
  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'Gemini API key is not configured in the server environment.' });
      return;
    }

    const validation = validateSinglePayload(req.body ?? {});
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error ?? 'Invalid request.' });
      return;
    }

    const payload: ValidatedSinglePayload = {
      ...validation.data,
      text: validation.data.text.replace(/\r\n/g, '\n').replace(/\n+/g, '\n\n'),
      style: validation.data.style || DEFAULT_DOCUMENTARY_STYLE,
    };

    try {
      const { response, usedModel } = await generateSingleAudioWithFallback(payload);

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'The model returned an empty audio response.' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      res.setHeader('Content-Type', inlineData?.mimeType || 'audio/wav');
      res.setHeader('X-TTS-Model', usedModel);
      res.setHeader('Cache-Control', 'no-store');
      res.send(wavBuffer);
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Single-speaker unary WAV generation
  app.post('/api/tts/generate', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'Gemini API key is not configured in the server environment.' });
      return;
    }

    const validation = validateSinglePayload(req.body ?? {});
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error ?? 'Invalid request.' });
      return;
    }

    const payload = validation.data;

    try {
      const { response, usedModel } = await generateSingleAudioWithFallback(payload);

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'The model returned an empty audio response. Try adjusting your script or direction.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: inlineData?.mimeType || 'audio/wav',
        model: usedModel,
        voiceName: payload.voiceName,
        sampleRate: 24000,
        channels: 1,
        bitDepth: 16,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Single-speaker streaming raw PCM (24kHz mono 16-bit LE) via SSE
  app.post('/api/tts/stream', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'Gemini API key is not configured in the server environment.' });
      return;
    }

    const validation = validateSinglePayload(req.body ?? {});
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error ?? 'Invalid request.' });
      return;
    }

    const payload = validation.data;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const responseStream = await ttsAi.models.generateContentStream({
        model: payload.model,
        contents: buildSingleParts(payload),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: payload.voiceName },
            },
          },
        },
      });

      let chunkCount = 0;
      for await (const chunk of responseStream) {
        if (closed) break;
        const data = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (data) {
          chunkCount += 1;
          res.write(`event: chunk\ndata: ${JSON.stringify({ pcmBase64: data, index: chunkCount })}\n\n`);
        }
      }

      if (!closed) {
        if (chunkCount === 0) {
          res.write(
            `event: error\ndata: ${JSON.stringify({ error: 'No audio chunks were streamed. Try revising your text.' })}\n\n`
          );
        } else {
          res.write(
            `event: done\ndata: ${JSON.stringify({ sampleRate: 24000, channels: 1, bitDepth: 16, chunks: chunkCount })}\n\n`
          );
        }
        res.end();
      }
    } catch (err) {
      if (!closed) {
        const parsed = parseGeminiError(err);
        res.write(`event: error\ndata: ${JSON.stringify({ error: parsed.message })}\n\n`);
        res.end();
      }
    }
  });

  // Dual-speaker dialogue unary WAV generation (gemini-3.8-flash-tts)
  app.post('/api/tts/dialogue', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'Gemini API key is not configured in the server environment.' });
      return;
    }

    const validation = validateDialoguePayload((req.body ?? {}) as Record<string, unknown>);
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error ?? 'Invalid dialogue request.' });
      return;
    }

    const payload = validation.data;

    try {
      const response = await withRetry(() =>
        ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: buildDialogueParts(payload),
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: payload.speakers.map((s) => ({
                  speaker: s.name,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: s.voiceName },
                  },
                })),
              },
            },
          },
        })
      );

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'The model returned an empty audio response for this dialogue.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: inlineData?.mimeType || 'audio/wav',
        model: 'gemini-3.8-flash-tts',
        sampleRate: 24000,
        channels: 1,
        bitDepth: 16,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Dual-speaker dialogue streaming raw PCM via SSE
  app.post('/api/tts/dialogue/stream', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'Gemini API key is not configured in the server environment.' });
      return;
    }

    const validation = validateDialoguePayload((req.body ?? {}) as Record<string, unknown>);
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error ?? 'Invalid dialogue request.' });
      return;
    }

    const payload = validation.data;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const responseStream = await ttsAi.models.generateContentStream({
        model: 'gemini-3.8-flash-tts',
        contents: buildDialogueParts(payload),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: payload.speakers.map((s) => ({
                speaker: s.name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: s.voiceName },
                },
              })),
            },
          },
        },
      });

      let chunkCount = 0;
      for await (const chunk of responseStream) {
        if (closed) break;
        const data = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (data) {
          chunkCount += 1;
          res.write(`event: chunk\ndata: ${JSON.stringify({ pcmBase64: data, index: chunkCount })}\n\n`);
        }
      }

      if (!closed) {
        if (chunkCount === 0) {
          res.write(
            `event: error\ndata: ${JSON.stringify({ error: 'No audio chunks were streamed for this dialogue.' })}\n\n`
          );
        } else {
          res.write(
            `event: done\ndata: ${JSON.stringify({ sampleRate: 24000, channels: 1, bitDepth: 16, chunks: chunkCount })}\n\n`
          );
        }
        res.end();
      }
    } catch (err) {
      if (!closed) {
        const parsed = parseGeminiError(err);
        res.write(`event: error\ndata: ${JSON.stringify({ error: parsed.message })}\n\n`);
        res.end();
      }
    }
  });

  const httpServer = createHttpServer(app);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Sonora Studio server listening on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
