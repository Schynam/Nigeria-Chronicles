import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Play } from 'lucide-react';
import {
  EPISODE_1_ACTS,
  EPISODE_1_FIGURES,
  EPISODE_1_FISCAL_COMPARISON,
  EPISODE_1_META,
} from '../data/episode1';
import { extractYouTubeVideoId } from '../data/series';

interface Episode1MonographProps {
  youtubeUrl: string;
  onSaveYoutubeUrl: (url: string) => void;
  onOpenSeriesHub: () => void;
  onOpenEpisode2: () => void;
}

export const Episode1Monograph: React.FC<Episode1MonographProps> = ({
  youtubeUrl,
  onSaveYoutubeUrl,
  onOpenSeriesHub,
  onOpenEpisode2,
}) => {
  const videoId =
    extractYouTubeVideoId(youtubeUrl) ??
    extractYouTubeVideoId(EPISODE_1_META.defaultYoutubeUrl) ??
    'ZpoEnGKY1Xs';

  const [embedStartSec, setEmbedStartSec] = useState<number>(0);
  const [autoplay, setAutoplay] = useState<boolean>(false);
  const [urlInput, setUrlInput] = useState<string>(youtubeUrl || EPISODE_1_META.defaultYoutubeUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    setUrlInput(youtubeUrl || EPISODE_1_META.defaultYoutubeUrl);
  }, [youtubeUrl]);

  const jumpToVideoTime = (sec: number, scrollToPlayer = false) => {
    setEmbedStartSec(Math.max(0, Math.floor(sec)));
    setAutoplay(true);
    if (scrollToPlayer) {
      document.getElementById('ep1-screening')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onSaveYoutubeUrl(EPISODE_1_META.defaultYoutubeUrl);
      setUrlInput(EPISODE_1_META.defaultYoutubeUrl);
      setUrlError(null);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
      return;
    }
    const parsed = extractYouTubeVideoId(trimmed);
    if (!parsed) {
      setUrlError('Please paste a valid YouTube URL (e.g. https://www.youtube.com/watch?v=...).');
      return;
    }
    onSaveYoutubeUrl(`https://www.youtube.com/watch?v=${parsed}`);
    setUrlError(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="pb-20 space-y-16">
      {/* Masthead */}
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
            <span className="text-[#14532D] font-medium">{EPISODE_1_META.episodeNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{EPISODE_1_META.eraRange}</span>
            <span aria-hidden="true">·</span>
            <span>Runtime {EPISODE_1_META.runtimeLabel}</span>
          </div>
          <span>YouTube Screening · Full Companion Monograph</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight text-[#181816] leading-[1.08] max-w-4xl text-balance">
          {EPISODE_1_META.title}
        </h1>

        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-3xl">
          {EPISODE_1_META.subtitle}
        </p>
      </section>

      {/* SECTION 1: YouTube Screening Room */}
      <section id="ep1-screening" className="scroll-mt-24">
        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          <div className="aspect-video w-full bg-[#121312]">
            <iframe
              key={`${videoId}-${embedStartSec}-${autoplay ? '1' : '0'}`}
              src={`https://www.youtube-nocookie.com/embed/${videoId}?start=${embedStartSec}&rel=0&modestbranding=1${
                autoplay ? '&autoplay=1' : ''
              }`}
              title={EPISODE_1_META.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          <div className="px-6 py-5 border-t border-[#E2DFD7] bg-[#FAF9F7] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#6B675E]">
                Synchronized Chapter Jumps (6 Acts · {EPISODE_1_META.runtimeLabel})
              </span>
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:underline underline-offset-4"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              {EPISODE_1_ACTS.map((act) => {
                const isActive = embedStartSec === act.startSec && autoplay;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => jumpToVideoTime(act.startSec)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#14532D] bg-[#14532D] text-white'
                        : 'border-[#D4CFC4] bg-white text-[#181816] hover:border-[#181816]'
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span className="font-mono opacity-80">{act.timeRangeLabel.split('–')[0].trim()}</span>
                    <span>{act.shortTitle}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSaveUrl}
              className="pt-4 border-t border-[#E2DFD7] flex flex-col sm:flex-row sm:items-center gap-2.5"
            >
              <label
                htmlFor="ep1-yt-input"
                className="text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0"
              >
                Episode 01 YouTube URL:
              </label>
              <input
                id="ep1-yt-input"
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUrlError(null);
                }}
                className="flex-1 px-3 py-1.5 text-xs font-mono text-[#181816] bg-white border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Saved
                  </>
                ) : (
                  'Update Embed'
                )}
              </button>
            </form>
            {urlError && <p className="text-xs text-[#DC2626]">{urlError}</p>}
          </div>
        </div>
      </section>

      {/* SECTION 2: Full Six-Act Transcript & Margin Notes */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-2">
            <div className="font-mono text-xs text-[#14532D]">Section I · Full Narrative Transcript</div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
              From 1903 Conquest to the 1914 Amalgamation
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Follow the complete 8:45 documentary narration with archival context notes and direct timestamp links into the screening player.
            </p>
          </div>
          <figure className="lg:col-span-5">
            <div className="aspect-video rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#181816]">
              <img
                src={EPISODE_1_META.coverSrc}
                alt={EPISODE_1_META.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="mt-2 text-xs font-serif italic text-[#6B675E]">
              {EPISODE_1_META.coverCaption}
            </figcaption>
          </figure>
        </div>

        <div className="space-y-12">
          {EPISODE_1_ACTS.map((act) => (
            <article
              key={act.id}
              className="pt-8 border-t border-[#E2DFD7] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 font-mono text-xs text-[#6B675E] tabular-nums">
                    <span className="text-[#14532D] font-medium">{act.indexLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{act.timeRangeLabel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToVideoTime(act.startSec, true)}
                    className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Jump to {act.timeRangeLabel.split('–')[0].trim()} in Video →
                  </button>
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181816]">
                  {act.title}
                </h3>

                <div className="space-y-4 max-w-2xl">
                  {act.paragraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className={`text-[15px] sm:text-base leading-[1.8] text-[#292524] ${
                        idx === 0
                          ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-[0.9] first-letter:mt-1 first-letter:text-[#181816]'
                          : ''
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </div>

              <aside className="lg:col-span-4 space-y-4 lg:pt-8">
                <div className="p-5 rounded-xl bg-white border border-[#E2DFD7] space-y-2">
                  <div className="font-mono text-[11px] text-[#14532D] uppercase tracking-wider">
                    Archival Note
                  </div>
                  <h4 className="font-serif text-base font-semibold text-[#181816]">
                    {act.marginNoteTitle}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#57534E]">
                    {act.marginNoteBody}
                  </p>
                </div>
                <p className="text-xs italic font-serif text-[#6B675E] px-1">
                  Visual Cue: {act.visualNote}
                </p>
              </aside>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 3: North vs. South Fiscal Ledger */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-6">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section II · Fiscal Ledger (1912–1914)</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            Why Britain Merged North &amp; South
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            A structural comparison of the Northern and Southern Protectorates on the eve of the 1914 Amalgamation.
          </p>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DFD7] bg-[#FAF9F7] font-mono text-xs text-[#6B675E]">
                  <th className="py-3.5 px-6">Dimension</th>
                  <th className="py-3.5 px-6 text-[#14532D]">Southern Protectorate</th>
                  <th className="py-3.5 px-6 text-[#181816]">Northern Protectorate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7] text-sm">
                {EPISODE_1_FISCAL_COMPARISON.map((row) => (
                  <tr key={row.dimension} className="hover:bg-[#FAF9F7]">
                    <td className="py-4 px-6 font-medium text-[#181816] whitespace-nowrap">
                      {row.dimension}
                    </td>
                    <td className="py-4 px-6 text-[#44403C] leading-relaxed">{row.south}</td>
                    <td className="py-4 px-6 text-[#44403C] leading-relaxed">{row.north}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 4: Key Figures */}
      <section className="pt-10 border-t border-[#E2DFD7] space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono text-xs text-[#14532D]">Section III · Key Figures</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181816]">
            Architects &amp; Resistors of the 1903–1914 Era
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {EPISODE_1_FIGURES.map((fig) => (
            <article
              key={fig.id}
              className="bg-white border border-[#E2DFD7] rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#6B675E]">
                  <span>{fig.location}</span>
                  <span>{fig.eraNote}</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#181816]">{fig.name}</h3>
                <div className="text-xs font-medium text-[#14532D]">{fig.role}</div>
                <p className="text-sm text-[#44403C] leading-relaxed pt-1">{fig.summary}</p>
              </div>
              <div className="pt-3 border-t border-[#E2DFD7]">
                <button
                  type="button"
                  onClick={() => jumpToVideoTime(fig.jumpSec, true)}
                  className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4 cursor-pointer"
                >
                  Jump to Scene in Episode 01 →
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Next Episode Banner */}
        <div className="p-6 sm:p-8 bg-[#181816] text-[#FAF9F7] rounded-xl flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs text-[#E6B87A]">Continue the Series · 1914 – 1929</div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold">
              Episode 02: Early Resistance &amp; The Aba Women’s War
            </h3>
            <p className="text-sm text-white/75 leading-relaxed">
              Explore the Lagos printing presses, Herbert Macaulay’s NNDP, the 1922 Clifford Constitution, and Ogu Umunwanyi across 6 archival plates.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenEpisode2}
            className="px-5 py-2.5 rounded-lg bg-[#FAF9F7] text-[#181816] text-xs font-semibold hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Episode 02 →
          </button>
        </div>
      </section>
    </div>
  );
};
