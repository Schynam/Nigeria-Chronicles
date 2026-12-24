import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { AudioTake } from '../types/studio';
import { formatBytes, formatTimecode, triggerWavDownload } from '../utils/audio';

interface TakeLibraryViewProps {
  takes: AudioTake[];
  activeTakeId: string | null;
  onSelectAndPlay: (take: AudioTake) => void;
  onLoadIntoEditor: (take: AudioTake) => void;
  onDeleteTake: (id: string) => void;
  onClearAll: () => void;
  onCreateFirst: () => void;
}

export const TakeLibraryView: React.FC<TakeLibraryViewProps> = ({
  takes,
  activeTakeId,
  onSelectAndPlay,
  onLoadIntoEditor,
  onDeleteTake,
  onClearAll,
  onCreateFirst,
}) => {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'single' | 'dialogue'>('all');

  const filteredTakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return takes.filter((take) => {
      if (modeFilter !== 'all' && take.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        take.title.toLowerCase().includes(q) ||
        take.scriptText.toLowerCase().includes(q) ||
        take.voiceSummary.toLowerCase().includes(q) ||
        take.styleSummary.toLowerCase().includes(q)
      );
    });
  }, [takes, query, modeFilter]);

  const formatTimestamp = (ms: number) => {
    const date = new Date(ms);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <section className="bg-white border border-[#E2E5E9] rounded-xl overflow-hidden">
      {/* Filter toolbar */}
      <div className="px-6 py-4 border-b border-[#ECEEF1] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-base font-semibold text-[#111315]">
            Take Library
          </h2>
          <span className="text-xs font-mono text-[#5B6470] tabular-nums">
            {takes.length} {takes.length === 1 ? 'take' : 'takes'} saved locally
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#808A97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search script or voice…"
              aria-label="Search takes"
              className="pl-8 pr-3 py-1.5 text-xs text-[#111315] placeholder:text-[#9AA3AF] bg-[#FAFBFB] border border-[#DCE0E6] rounded-lg w-48 sm:w-56 focus:outline-none focus:border-[#111315]"
            />
          </div>

          {/* Segmented mode filter */}
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F5] rounded-lg" role="group" aria-label="Filter by mode">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'single', label: 'Single' },
                { id: 'dialogue', label: 'Dialogue' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setModeFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  modeFilter === opt.id
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#5B6470] hover:text-[#111315]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {takes.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-[#5B6470] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {takes.length === 0 ? (
        <div className="px-6 py-16 text-center max-w-md mx-auto">
          <h3 className="font-display text-base font-semibold text-[#111315]">
            No generated takes yet
          </h3>
          <p className="text-sm text-[#5B6470] mt-2 leading-relaxed">
            Every speech render and live stream is automatically stored as a downloadable 24 kHz WAV file in your browser library.
          </p>
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-5 px-4 py-2 rounded-lg bg-[#E54826] text-white text-xs font-medium hover:bg-[#CF3D1E] transition-colors cursor-pointer"
          >
            Create First Take
          </button>
        </div>
      ) : filteredTakes.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm text-[#5B6470]">
            No takes match your current search or filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECEEF1] text-xs font-medium text-[#5B6470]">
                <th className="py-3 px-6">Take</th>
                <th className="py-3 px-4">Voice &amp; Mode</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Size</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF1] text-sm">
              {filteredTakes.map((take) => {
                const isSelected = take.id === activeTakeId;
                return (
                  <tr
                    key={take.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#FFF7F5]' : 'hover:bg-[#FAFBFB]'
                    }`}
                  >
                    <td className="py-3.5 px-6 max-w-[340px]">
                      <div className="font-medium text-[#111315] truncate">
                        {take.title}
                      </div>
                      <div className="text-xs text-[#6B7480] truncate mt-0.5">
                        {take.scriptText}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-xs text-[#111315]">{take.voiceSummary}</div>
                      <div className="text-xs text-[#6B7480] mt-0.5">
                        {take.mode === 'dialogue' ? 'Dialogue' : 'Single Voice'} ·{' '}
                        {take.delivery === 'stream' ? 'Streamed' : 'Studio WAV'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#111315] tabular-nums whitespace-nowrap">
                      {formatTimecode(take.durationSec)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#5B6470] tabular-nums whitespace-nowrap">
                      {formatBytes(take.byteLength)}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[#5B6470] whitespace-nowrap">
                      {formatTimestamp(take.createdAt)}
                    </td>

                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectAndPlay(take)}
                          title="Load and play in deck"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DCE0E6] bg-white text-xs font-medium text-[#111315] hover:border-[#111315] transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Play
                        </button>

                        <button
                          type="button"
                          onClick={() => onLoadIntoEditor(take)}
                          title="Load script back into editor"
                          className="p-1.5 rounded-md text-[#5B6470] hover:text-[#111315] hover:bg-[#ECEEF1] transition-colors cursor-pointer"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const slug = take.title
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/^-|-$/g, '')
                              .slice(0, 42);
                            triggerWavDownload(take.wavBlob, `${slug || 'sonora-take'}.wav`);
                          }}
                          title="Download WAV"
                          className="p-1.5 rounded-md text-[#5B6470] hover:text-[#111315] hover:bg-[#ECEEF1] transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTake(take.id)}
                          title="Delete take"
                          className="p-1.5 rounded-md text-[#5B6470] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
