import React from 'react';
import { ArrowUpRight, Volume2 } from 'lucide-react';
import { EXPRESSIVE_CUES, VOICE_PROFILES } from '../data/presets';
import { PrebuiltVoice } from '../types/studio';

interface VoicePresetsViewProps {
  selectedVoice: PrebuiltVoice;
  isBusy: boolean;
  auditioningVoice: PrebuiltVoice | null;
  onAuditionVoice: (voice: PrebuiltVoice) => void;
  onUseVoice: (voice: PrebuiltVoice, sampleStyle: string, sampleLine: string) => void;
}

export const VoicePresetsView: React.FC<VoicePresetsViewProps> = ({
  selectedVoice,
  isBusy,
  auditioningVoice,
  onAuditionVoice,
  onUseVoice,
}) => {
  return (
    <div className="space-y-8">
      {/* Voice Cast Catalog */}
      <section className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111315]">
              Studio Voice Cast
            </h2>
            <p className="text-xs text-[#5B6470] mt-0.5">
              Audition any voice with its reference line or load it directly into the script editor.
            </p>
          </div>
          <span className="text-xs font-mono text-[#5B6470] tabular-nums">
            5 voices · 24 kHz mono
          </span>
        </div>

        <div className="divide-y divide-[#ECEEF1]">
          {VOICE_PROFILES.map((voice) => {
            const isActive = voice.name === selectedVoice;
            const isAuditioning = auditioningVoice === voice.name;
            return (
              <div
                key={voice.name}
                className="px-6 py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-[#111315]">
                      {voice.name}
                    </h3>
                    {isActive && (
                      <span className="text-xs font-medium text-[#E54826]">Active</span>
                    )}
                  </div>
                  <p className="text-xs text-[#5B6470] mt-0.5">{voice.register}</p>
                  <p className="text-xs text-[#6B7480] mt-2 leading-relaxed">
                    {voice.bestFor}
                  </p>
                </div>

                <div className="md:col-span-6">
                  <p className="text-sm text-[#111315] leading-relaxed">
                    “{voice.sampleLine}”
                  </p>
                  <p className="text-xs text-[#5B6470] mt-2">
                    Direction: {voice.sampleStyle}
                  </p>
                </div>

                <div className="md:col-span-3 flex flex-wrap md:justify-end items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onAuditionVoice(voice.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8DCE2] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {isAuditioning ? 'Generating…' : 'Audition'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUseVoice(voice.name, voice.sampleStyle, voice.sampleLine)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111315] text-white text-xs font-medium hover:bg-[#2A2F36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use Voice
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Expressive Direction & Cue Reference */}
      <section className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEEF1]">
          <h2 className="font-display text-base font-semibold text-[#111315]">
            Expressive Markup &amp; Backchannel Reference
          </h2>
          <p className="text-xs text-[#5B6470] mt-0.5">
            Supported by the Expressive speech engine for lifelike breath, reaction, and podcast pacing.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECEEF1] text-xs font-medium text-[#5B6470]">
                <th className="py-3 px-6">Cue Token</th>
                <th className="py-3 px-6">Effect</th>
                <th className="py-3 px-6">Mode</th>
                <th className="py-3 px-6">Example Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF1] text-sm">
              {EXPRESSIVE_CUES.map((cue) => (
                <tr key={cue.token} className="hover:bg-[#FAFBFB]">
                  <td className="py-3 px-6 font-mono text-xs text-[#111315] whitespace-nowrap">
                    {cue.token}
                  </td>
                  <td className="py-3 px-6 text-[#111315]">{cue.detail}</td>
                  <td className="py-3 px-6 text-xs text-[#5B6470] whitespace-nowrap">
                    {cue.dialogueOnly ? 'Dialogue Studio' : 'Single & Dialogue'}
                  </td>
                  <td className="py-3 px-6 text-xs text-[#5B6470]">
                    {cue.token === '<breath>' && 'Welcome back! <breath> Today we cover acoustic design.'}
                    {cue.token === '<laugh>' && 'I promise I tested it twice! <laugh> Well, almost twice.'}
                    {cue.token === '<gasp>' && 'Wait— <gasp> the signal just returned on channel four.'}
                    {cue.token === '|yeah|' && 'That makes total sense, |yeah| we saw the exact same curve.'}
                    {cue.token === '|mhm|' && '|mhm| Go on, what happened right after the cut?'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
