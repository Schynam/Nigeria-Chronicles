import React, { useRef } from 'react';
import { Volume2 } from 'lucide-react';
import {
  EXPRESSIVE_CUES,
  SINGLE_TEMPLATES,
  STYLE_PRESETS,
  VOICE_PROFILES,
} from '../data/presets';
import { DeliveryMode, PrebuiltVoice, TtsModel } from '../types/studio';
import { estimateSpeechSeconds } from '../utils/audio';

interface SingleVoiceStudioProps {
  text: string;
  onTextChange: (next: string) => void;
  voiceName: PrebuiltVoice;
  onVoiceChange: (voice: PrebuiltVoice) => void;
  style: string;
  onStyleChange: (style: string) => void;
  model: TtsModel;
  onModelChange: (model: TtsModel) => void;
  delivery: DeliveryMode;
  onDeliveryChange: (delivery: DeliveryMode) => void;
  isBusy: boolean;
  auditioningVoice: PrebuiltVoice | null;
  onAuditionVoice: (voice: PrebuiltVoice) => void;
}

const MAX_CHARS = 6000;

export const SingleVoiceStudio: React.FC<SingleVoiceStudioProps> = ({
  text,
  onTextChange,
  voiceName,
  onVoiceChange,
  style,
  onStyleChange,
  model,
  onModelChange,
  delivery,
  onDeliveryChange,
  isBusy,
  auditioningVoice,
  onAuditionVoice,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertCueAtCursor = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      onTextChange(text ? `${text} ${token} ` : `${token} `);
    } else {
      const start = el.selectionStart ?? text.length;
      const end = el.selectionEnd ?? text.length;
      const before = text.slice(0, start);
      const after = text.slice(end);
      const padBefore = before.length > 0 && !/\s$/.test(before) ? ' ' : '';
      const padAfter = after.length > 0 && !/^\s/.test(after) ? ' ' : ' ';
      const nextValue = `${before}${padBefore}${token}${padAfter}${after}`;
      onTextChange(nextValue);

      const nextCursor = start + padBefore.length + token.length + padAfter.length;
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      });
    }

    // Vocal burst cues work best on the Expressive Voice Design engine
    if (model !== 'gemini-3.8-flash-tts') {
      onModelChange('gemini-3.8-flash-tts');
    }
  };

  const singleCues = EXPRESSIVE_CUES.filter((c) => !c.dialogueOnly);
  const estSeconds = estimateSpeechSeconds(text);
  const hasExpressiveCues = /<(breath|laugh|gasp)>/i.test(text);

  return (
    <div className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Left primary script editor */}
      <div className="lg:col-span-7 xl:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E2E5E9]">
        {/* Editor header + quick starter templates */}
        <div className="px-6 py-4 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#111315]">
            Script Editor
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <span className="text-[#808A97]">Templates:</span>
            {SINGLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onTextChange(tpl.text);
                  onVoiceChange(tpl.voiceName);
                  onStyleChange(tpl.style);
                  onModelChange(tpl.model);
                }}
                className="text-[#5B6470] hover:text-[#111315] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tpl.title}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea canvas */}
        <div className="flex-1 p-6 flex flex-col">
          <label htmlFor="single-script-input" className="sr-only">
            Speech script text
          </label>
          <textarea
            id="single-script-input"
            ref={textareaRef}
            value={text}
            onChange={(e) => onTextChange(e.target.value.slice(0, MAX_CHARS))}
            placeholder="Write or paste the script you want spoken aloud. Use punctuation for natural pacing, or insert expressive cues below."
            rows={11}
            className="w-full flex-1 min-h-[260px] resize-y text-[15px] leading-[1.7] text-[#111315] placeholder:text-[#9AA3AF] bg-transparent border-0 focus:outline-none"
          />
        </div>

        {/* Expressive cues bar */}
        <div className="px-6 py-3 border-t border-[#ECEEF1] bg-[#FAFBFB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#5B6470] mr-1">Insert vocal cue:</span>
            {singleCues.map((cue) => (
              <button
                key={cue.token}
                type="button"
                title={cue.detail}
                onClick={() => insertCueAtCursor(cue.token)}
                className="px-2.5 py-1 rounded-md border border-[#DCE0E6] bg-white text-xs font-mono text-[#111315] hover:border-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {cue.token}
              </button>
            ))}
          </div>
          {hasExpressiveCues && model === 'gemini-3.8-flash-lite-tts' && (
            <button
              type="button"
              onClick={() => onModelChange('gemini-3.8-flash-tts')}
              className="text-xs text-[#E54826] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to Expressive engine for vocal cues
            </button>
          )}
        </div>

        {/* Unboxed script metadata footer */}
        <div className="px-6 py-3 border-t border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6470]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>{text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars</span>
            <span className="text-[#C0C6CF]" aria-hidden="true">·</span>
            <span>~{estSeconds}s est.</span>
            <span className="text-[#C0C6CF]" aria-hidden="true">·</span>
            <span>24 kHz mono</span>
          </div>
          <button
            type="button"
            onClick={() => onTextChange('')}
            disabled={!text}
            className="text-xs text-[#5B6470] hover:text-[#111315] disabled:opacity-35 transition-colors cursor-pointer"
          >
            Clear script
          </button>
        </div>
      </div>

      {/* Right studio inspector */}
      <aside className="lg:col-span-5 xl:col-span-4 flex flex-col divide-y divide-[#ECEEF1]">
        {/* Delivery & Engine */}
        <div className="p-6 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#111315] mb-2">
              Output Delivery
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Output delivery mode">
              <button
                type="button"
                onClick={() => onDeliveryChange('wav')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  delivery === 'wav'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Studio WAV
              </button>
              <button
                type="button"
                onClick={() => onDeliveryChange('stream')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  delivery === 'stream'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Live Stream
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#5B6470] leading-relaxed">
              {delivery === 'wav'
                ? 'Renders a complete 24 kHz WAV file ready for scrubbing and export.'
                : 'Streams raw 24 kHz PCM chunks for immediate playback, then saves as WAV.'}
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#111315] mb-2">
              Speech Engine
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Speech engine">
              <button
                type="button"
                onClick={() => onModelChange('gemini-3.8-flash-lite-tts')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  model === 'gemini-3.8-flash-lite-tts'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => onModelChange('gemini-3.8-flash-tts')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  model === 'gemini-3.8-flash-tts'
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                Expressive
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#5B6470] leading-relaxed">
              {model === 'gemini-3.8-flash-lite-tts'
                ? 'Fast, crisp narration ideal for briefings, articles, and guides.'
                : 'Flagship voice design engine for custom personas and vocal bursts.'}
            </p>
          </div>
        </div>

        {/* Voice cast selector */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#111315]">Voice</span>
            <span className="text-xs text-[#5B6470]">{voiceName}</span>
          </div>
          <div className="divide-y divide-[#ECEEF1] border-t border-b border-[#ECEEF1]">
            {VOICE_PROFILES.map((voice) => {
              const selected = voice.name === voiceName;
              const isAuditioning = auditioningVoice === voice.name;
              return (
                <div
                  key={voice.name}
                  className={`py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    selected ? 'bg-[#FAFBFB] -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onVoiceChange(voice.name)}
                    className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E54826] rounded"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          selected ? 'text-[#E54826]' : 'text-[#111315]'
                        }`}
                      >
                        {voice.name}
                      </span>
                      <span className="text-[#C0C6CF]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#5B6470] truncate">{voice.register}</span>
                    </div>
                    <p className="text-xs text-[#6B7480] truncate mt-0.5">{voice.character}</p>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onAuditionVoice(voice.name)}
                    title={`Audition ${voice.name}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E5E9] bg-white text-xs text-[#111315] hover:border-[#111315] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {isAuditioning ? 'Playing…' : 'Sample'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Voice direction / style metadata */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="voice-style-input" className="text-xs font-medium text-[#111315]">
              Delivery Direction
            </label>
            {style && (
              <button
                type="button"
                onClick={() => onStyleChange('')}
                className="text-xs text-[#5B6470] hover:text-[#111315] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <input
            id="voice-style-input"
            type="text"
            value={style}
            maxLength={300}
            onChange={(e) => onStyleChange(e.target.value)}
            placeholder="e.g. Warm, unhurried documentary narrator"
            className="w-full px-3 py-2 text-sm text-[#111315] placeholder:text-[#9AA3AF] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315] transition-colors"
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {STYLE_PRESETS.map((preset) => {
              const active = style === preset.direction;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onStyleChange(preset.direction)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#111315] bg-[#111315] text-white'
                      : 'border-[#E2E5E9] bg-white text-[#5B6470] hover:text-[#111315] hover:border-[#BFC6D0]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
};
