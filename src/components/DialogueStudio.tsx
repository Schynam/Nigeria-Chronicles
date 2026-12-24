import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { DIALOGUE_TEMPLATES, EXPRESSIVE_CUES, VOICE_PROFILES } from '../data/presets';
import {
  DeliveryMode,
  DialogueSpeaker,
  DialogueTurn,
  PrebuiltVoice,
} from '../types/studio';
import { estimateSpeechSeconds } from '../utils/audio';

interface DialogueStudioProps {
  speakers: [DialogueSpeaker, DialogueSpeaker];
  onSpeakersChange: (next: [DialogueSpeaker, DialogueSpeaker]) => void;
  turns: DialogueTurn[];
  onTurnsChange: (next: DialogueTurn[]) => void;
  delivery: DeliveryMode;
  onDeliveryChange: (delivery: DeliveryMode) => void;
}

export const DialogueStudio: React.FC<DialogueStudioProps> = ({
  speakers,
  onSpeakersChange,
  turns,
  onTurnsChange,
  delivery,
  onDeliveryChange,
}) => {
  const [focusedTurnId, setFocusedTurnId] = useState<string>(turns[0]?.id ?? '');

  const speakerMap = new Map(speakers.map((s) => [s.id, s]));

  const updateSpeaker = (index: 0 | 1, patch: Partial<DialogueSpeaker>) => {
    const next: [DialogueSpeaker, DialogueSpeaker] = [
      index === 0 ? { ...speakers[0], ...patch } : speakers[0],
      index === 1 ? { ...speakers[1], ...patch } : speakers[1],
    ];
    onSpeakersChange(next);
  };

  const updateTurn = (turnId: string, patch: Partial<DialogueTurn>) => {
    onTurnsChange(turns.map((t) => (t.id === turnId ? { ...t, ...patch } : t)));
  };

  const addTurn = () => {
    const lastSpeakerId = turns[turns.length - 1]?.speakerId;
    const nextSpeakerId =
      lastSpeakerId === speakers[0].id ? speakers[1].id : speakers[0].id;
    const newId = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onTurnsChange([
      ...turns,
      { id: newId, speakerId: nextSpeakerId, text: '', styleOverride: '' },
    ]);
    setFocusedTurnId(newId);
  };

  const removeTurn = (turnId: string) => {
    if (turns.length <= 1) return;
    onTurnsChange(turns.filter((t) => t.id !== turnId));
  };

  const moveTurn = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= turns.length) return;
    const copy = [...turns];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onTurnsChange(copy);
  };

  const insertCueIntoActiveTurn = (token: string) => {
    const targetId = turns.some((t) => t.id === focusedTurnId)
      ? focusedTurnId
      : turns[turns.length - 1]?.id;
    if (!targetId) return;
    const turn = turns.find((t) => t.id === targetId);
    if (!turn) return;
    const needsSpace = turn.text.length > 0 && !/\s$/.test(turn.text);
    updateTurn(targetId, { text: `${turn.text}${needsSpace ? ' ' : ''}${token} ` });
  };

  const combinedText = turns.map((t) => t.text).join(' ');
  const totalChars = turns.reduce((sum, t) => sum + t.text.length, 0);
  const estSeconds = estimateSpeechSeconds(combinedText);

  return (
    <div className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Left screenplay / podcast turn editor */}
      <div className="lg:col-span-7 xl:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E2E5E9]">
        {/* Header + dialogue starter templates */}
        <div className="px-6 py-4 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#111315]">
            Dual-Speaker Screenplay
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <span className="text-[#808A97]">Templates:</span>
            {DIALOGUE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onSpeakersChange([
                    { ...tpl.speakers[0] },
                    { ...tpl.speakers[1] },
                  ]);
                  onTurnsChange(tpl.turns.map((t) => ({ ...t })));
                  setFocusedTurnId(tpl.turns[0]?.id ?? '');
                }}
                className="text-[#5B6470] hover:text-[#111315] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tpl.title}
              </button>
            ))}
          </div>
        </div>

        {/* Turn rows */}
        <div className="divide-y divide-[#ECEEF1] flex-1">
          {turns.map((turn, index) => {
            const spk = speakerMap.get(turn.speakerId) ?? speakers[0];
            const isFirstSpeaker = spk.id === speakers[0].id;
            const isFocused = focusedTurnId === turn.id;
            return (
              <div
                key={turn.id}
                className={`px-6 py-4 transition-colors ${
                  isFocused ? 'bg-[#FAFBFB]' : 'bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#808A97] tabular-nums w-5">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSpk = isFirstSpeaker ? speakers[1] : speakers[0];
                        updateTurn(turn.id, { speakerId: nextSpk.id });
                      }}
                      title="Click to switch speaker"
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isFirstSpeaker
                          ? 'border-[#111315] bg-[#111315] text-white'
                          : 'border-[#D8DCE2] bg-white text-[#111315] hover:border-[#111315]'
                      }`}
                    >
                      {spk.name || (isFirstSpeaker ? 'Speaker 1' : 'Speaker 2')}
                    </button>
                    <span className="text-xs text-[#808A97]">{spk.voiceName}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveTurn(index, -1)}
                      disabled={index === 0}
                      aria-label="Move line up"
                      className="p-1.5 rounded text-[#5B6470] hover:text-[#111315] hover:bg-[#ECEEF1] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTurn(index, 1)}
                      disabled={index === turns.length - 1}
                      aria-label="Move line down"
                      className="p-1.5 rounded text-[#5B6470] hover:text-[#111315] hover:bg-[#ECEEF1] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTurn(turn.id)}
                      disabled={turns.length <= 1}
                      aria-label="Remove line"
                      className="p-1.5 rounded text-[#5B6470] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  value={turn.text}
                  onFocus={() => setFocusedTurnId(turn.id)}
                  onChange={(e) => updateTurn(turn.id, { text: e.target.value })}
                  rows={2}
                  placeholder={`Write dialogue for ${spk.name || 'speaker'}…`}
                  className="w-full pl-8 text-[15px] leading-relaxed text-[#111315] placeholder:text-[#9AA3AF] bg-transparent border-0 focus:outline-none resize-y"
                />

                <div className="pl-8 mt-1.5">
                  <input
                    type="text"
                    value={turn.styleOverride}
                    onFocus={() => setFocusedTurnId(turn.id)}
                    onChange={(e) => updateTurn(turn.id, { styleOverride: e.target.value })}
                    placeholder="Optional per-line direction override (defaults to speaker persona)"
                    className="w-full text-xs text-[#5B6470] placeholder:text-[#A3ACB8] bg-transparent border-b border-transparent focus:border-[#DCE0E6] py-1 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Add turn + expressive & backchanneling cues */}
        <div className="px-6 py-3.5 border-t border-[#ECEEF1] bg-[#FAFBFB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#5B6470] mr-1">Insert into active line:</span>
            {EXPRESSIVE_CUES.map((cue) => (
              <button
                key={cue.token}
                type="button"
                title={cue.detail}
                onClick={() => insertCueIntoActiveTurn(cue.token)}
                className="px-2 py-1 rounded-md border border-[#DCE0E6] bg-white text-xs font-mono text-[#111315] hover:border-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {cue.token}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={addTurn}
            disabled={turns.length >= 40}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8DCE2] bg-white text-xs font-medium text-[#111315] hover:bg-[#F1F3F5] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Line
          </button>
        </div>

        {/* Footer metadata */}
        <div className="px-6 py-3 border-t border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6470]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>{turns.length} lines</span>
            <span className="text-[#C0C6CF]" aria-hidden="true">·</span>
            <span>{totalChars.toLocaleString()} chars</span>
            <span className="text-[#C0C6CF]" aria-hidden="true">·</span>
            <span>~{estSeconds}s est.</span>
          </div>
          <span className="text-xs text-[#5B6470]">
            Expressive dual-speaker engine active
          </span>
        </div>
      </div>

      {/* Right inspector: delivery + 2-speaker casting */}
      <aside className="lg:col-span-5 xl:col-span-4 flex flex-col divide-y divide-[#ECEEF1]">
        <div className="p-6">
          <span className="block text-xs font-medium text-[#111315] mb-2">
            Output Delivery
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Dialogue output delivery">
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
          <p className="mt-2 text-xs text-[#5B6470] leading-relaxed">
            Dual-speaker podcasts and screenplays render via the Expressive engine with natural turn transitions, backchannels, and vocal cues.
          </p>
        </div>

        {([0, 1] as const).map((idx) => {
          const speaker = speakers[idx];
          return (
            <div key={speaker.id} className="p-6 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#111315]">
                  Speaker {idx + 1}
                </h3>
                <span className="text-xs text-[#5B6470]">
                  {idx === 0 ? 'Lead channel' : 'Co-host channel'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`speaker-name-${idx}`}
                    className="block text-xs text-[#5B6470] mb-1"
                  >
                    Name
                  </label>
                  <input
                    id={`speaker-name-${idx}`}
                    type="text"
                    value={speaker.name}
                    maxLength={40}
                    onChange={(e) => updateSpeaker(idx, { name: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315]"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`speaker-voice-${idx}`}
                    className="block text-xs text-[#5B6470] mb-1"
                  >
                    Voice
                  </label>
                  <select
                    id={`speaker-voice-${idx}`}
                    value={speaker.voiceName}
                    onChange={(e) =>
                      updateSpeaker(idx, { voiceName: e.target.value as PrebuiltVoice })
                    }
                    className="w-full px-3 py-1.5 text-sm text-[#111315] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315]"
                  >
                    {VOICE_PROFILES.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.register})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`speaker-style-${idx}`}
                  className="block text-xs text-[#5B6470] mb-1"
                >
                  Persona &amp; Delivery Style
                </label>
                <input
                  id={`speaker-style-${idx}`}
                  type="text"
                  value={speaker.style}
                  maxLength={300}
                  onChange={(e) => updateSpeaker(idx, { style: e.target.value })}
                  placeholder="e.g. Curious, articulate co-host"
                  className="w-full px-3 py-1.5 text-sm text-[#111315] placeholder:text-[#9AA3AF] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg focus:outline-none focus:border-[#111315]"
                />
              </div>
            </div>
          );
        })}
      </aside>
    </div>
  );
};
