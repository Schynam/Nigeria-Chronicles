import { GoogleGenAI } from '@google/genai';

export const maxDuration = 60;

const ALLOWED_VOICES = new Set(['Charon', 'Kore', 'Fenrir', 'Puck', 'Zephyr']);
const ALLOWED_MODELS = new Set(['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']);

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: 'GEMINI_API_KEY is not configured in the server environment.' },
      { status: 500 }
    );
  }

  let body: { text?: unknown; voiceName?: unknown; style?: unknown; model?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return Response.json({ error: 'Please provide text to synthesize.' }, { status: 400 });
  }

  const voiceName =
    typeof body.voiceName === 'string' && ALLOWED_VOICES.has(body.voiceName)
      ? body.voiceName
      : 'Charon';

  const model =
    typeof body.model === 'string' && ALLOWED_MODELS.has(body.model)
      ? body.model
      : 'gemini-3.8-flash-lite-tts';

  const style =
    typeof body.style === 'string' && body.style.trim().length > 0
      ? body.style.trim()
      : 'Unhurried, authoritative documentary narrator with warm gravitas';

  try {
    const response = await ttsAi.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: { style },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data;

    if (!base64Audio) {
      return Response.json(
        { error: 'The model returned an empty audio response.' },
        { status: 502 }
      );
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    return new Response(wavBuffer, {
      status: 200,
      headers: {
        'Content-Type': inlineData?.mimeType || 'audio/wav',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Voiceover synthesis failed.';
    return Response.json({ error: message }, { status: 500 });
  }
}
