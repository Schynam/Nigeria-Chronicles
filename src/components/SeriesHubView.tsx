import React, { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import {
  SERIES_EPISODES,
  SERIES_MILESTONES,
  SeriesEpisode,
} from '../data/series';

interface SeriesHubViewProps {
  youtubeUrls: Record<string, string>;
  onOpenEpisode1: () => void;
  onOpenEpisode2: () => void;
  onOpenEpisode3: (startSec?: number) => void;
}

export const SeriesHubView: React.FC<SeriesHubViewProps> = ({
  youtubeUrls,
  onOpenEpisode1,
  onOpenEpisode2,
  onOpenEpisode3,
}) => {
  const [episodeFilter, setEpisodeFilter] = useState<'all' | 'available' | 'upcoming'>('all');
  const [milestoneFilter, setMilestoneFilter] = useState<'all' | 'ep-01' | 'ep-02' | 'ep-03' | 'later'>('all');
  const [previewEpisode, setPreviewEpisode] = useState<SeriesEpisode | null>(null);

  const featuredEp3 = SERIES_EPISODES.find((e) => e.id === 'ep-03')!;

  const filteredEpisodes = SERIES_EPISODES.filter((ep) => {
    if (episodeFilter === 'available') {
      return ep.status === 'youtube' || ep.status === 'interactive';
    }
    if (episodeFilter === 'upcoming') {
      return ep.status === 'next' || ep.status === 'planned';
    }
    return true;
  });

  const filteredMilestones = SERIES_MILESTONES.filter((m) => {
    if (milestoneFilter === 'all') return true;
    if (milestoneFilter === 'later') return m.episodeId === 'ep-04' || m.episodeId === 'ep-05';
    return m.episodeId === milestoneFilter;
  });

  const handleOpenEpisode = (ep: SeriesEpisode) => {
    if (ep.id === 'ep-01') {
      onOpenEpisode1();
    } else if (ep.id === 'ep-02') {
      onOpenEpisode2();
    } else if (ep.id === 'ep-03') {
      onOpenEpisode3(0);
    } else {
      setPreviewEpisode(ep);
    }
  };

  return (
    <div className="pb-16 sm:pb-24 space-y-16">
      {/* Featured Marquee Hero — Episode 03 Now Screening */}
      <section aria-labelledby="series-hero-title" className="pt-10 sm:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#6B675E]">
                <span className="text-[#14532D] font-medium">Five-Part Documentary Series</span>
                <span aria-hidden="true">·</span>
                <span>1903 – 1960</span>
                <span aria-hidden="true">·</span>
                <span>Episode 03 Now Screening</span>
              </div>

              <h1
                id="series-hero-title"
                className="mt-4 font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#181816] leading-[1.1] text-balance"
              >
                Nigeria: The Road to Independence
              </h1>

              <p className="mt-4 text-base text-[#57534E] leading-relaxed max-w-xl">
                An archival documentary monograph and companion screening library tracing Nigeria’s constitutional, press, labor, and grassroots movements from the 1903 conquest of Kano and Sokoto through October 1, 1960.
              </p>

              <div className="mt-7 pt-6 border-t border-[#E2DFD7]">
                <div className="font-mono text-xs text-[#6B675E]">
                  Featured Release · {featuredEp3.numberLabel} · {featuredEp3.eraLabel} · {featuredEp3.runtimeLabel}
                </div>
                <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#181816]">
                  {featuredEp3.title}
                </h2>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                  {featuredEp3.summary}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenEpisode3(0)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14532D] text-[#FAF9F7] text-sm font-medium hover:bg-[#114425] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Episode 03
              </button>

              <button
                type="button"
                onClick={onOpenEpisode1}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4CFC4] bg-white text-[#181816] text-sm font-medium hover:border-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Episode 01
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenEpisode2}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4CFC4] bg-white text-[#181816] text-sm font-medium hover:border-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Episode 02
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-xl overflow-hidden border border-[#E2DFD7] bg-[#181816]">
              <img
                src={featuredEp3.coverSrc}
                alt={featuredEp3.coverAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <div className="font-mono text-xs text-[#E6B87A]">
                  {featuredEp3.numberLabel} · {featuredEp3.eraLabel} · 6 Archival Plates
                </div>
                <p className="font-serif text-xl font-medium mt-1">
                  “Show the light and the people will find the way.”
                </p>
                <p className="text-xs text-white/75 mt-1">
                  West African Pilot masthead motto, Lagos, November 1937
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Series Catalog */}
      <section id="episodes" className="pt-10 border-t border-[#E2DFD7] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181816]">
              Documentary Episodes
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Five chronological chapters from colonial amalgamation to independence.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg" role="group" aria-label="Filter episodes">
            {(
              [
                { id: 'all', label: 'All Episodes' },
                { id: 'available', label: 'Available' },
                { id: 'upcoming', label: 'Upcoming' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEpisodeFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  episodeFilter === opt.id
                    ? 'bg-white text-[#181816] shadow-xs'
                    : 'text-[#57534E] hover:text-[#181816]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E2DFD7] border-t border-b border-[#E2DFD7] bg-white rounded-xl overflow-hidden border">
          {filteredEpisodes.map((ep) => {
            const hasYoutube = Boolean(youtubeUrls[ep.id] || ep.defaultYoutubeUrl);
            const isAvailable = ep.status === 'interactive' || ep.status === 'youtube';
            return (
              <article
                key={ep.id}
                className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center hover:bg-[#FAF9F7]/70 transition-colors"
              >
                <div className="md:col-span-3">
                  <div className="aspect-video rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#181816]">
                    <img
                      src={ep.coverSrc}
                      alt={ep.coverAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="md:col-span-6 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[#6B675E]">
                    <span className={isAvailable ? 'text-[#14532D] font-medium' : 'text-[#57534E]'}>
                      {hasYoutube ? 'Released on YouTube' : ep.statusLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ep.numberLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ep.eraLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ep.runtimeLabel}</span>
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#181816]">
                    {ep.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    {ep.summary}
                  </p>
                  <p className="text-xs text-[#78716C] pt-1">
                    Key figures: {ep.keyFigures.join(' · ')}
                  </p>
                </div>

                <div className="md:col-span-3 flex md:justify-end">
                  <button
                    type="button"
                    onClick={() => handleOpenEpisode(ep)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      ep.id === 'ep-03'
                        ? 'bg-[#14532D] text-[#FAF9F7] hover:bg-[#114425]'
                        : isAvailable
                        ? 'border border-[#181816] bg-white text-[#181816] hover:bg-[#181816] hover:text-white'
                        : 'border border-[#D4CFC4] bg-[#FAF9F7] text-[#57534E] hover:border-[#181816] hover:text-[#181816]'
                    }`}
                  >
                    {ep.id === 'ep-03' && 'Watch Episode 03'}
                    {ep.id === 'ep-01' && 'Watch Episode 01'}
                    {ep.id === 'ep-02' && 'Open Episode 02'}
                    {(ep.id === 'ep-04' || ep.id === 'ep-05') && 'Preview Outline'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Inline outline callout for upcoming Episode 04 / 05 */}
        {previewEpisode && (
          <div className="p-6 bg-white border border-[#E2DFD7] rounded-xl flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <div className="font-mono text-xs text-[#6B675E]">
                Upcoming Outline · {previewEpisode.numberLabel} · {previewEpisode.eraLabel}
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#181816]">
                {previewEpisode.title}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {previewEpisode.summary}
              </p>
              <p className="text-xs text-[#78716C]">
                Planned figures &amp; topics: {previewEpisode.keyFigures.join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewEpisode(null)}
              className="text-xs text-[#57534E] hover:text-[#181816] underline underline-offset-4 cursor-pointer"
            >
              Close outline
            </button>
          </div>
        )}
      </section>

      {/* Series Historical Milestones Timeline */}
      <section id="timeline" className="pt-10 border-t border-[#E2DFD7] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181816]">
              Historical Milestones (1903 – 1960)
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Follow the turning points linking all five episodes of the series.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg" role="group" aria-label="Filter milestones by episode">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'ep-01', label: 'Ep. 01' },
                { id: 'ep-02', label: 'Ep. 02' },
                { id: 'ep-03', label: 'Ep. 03' },
                { id: 'later', label: 'Ep. 04–05' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMilestoneFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  milestoneFilter === opt.id
                    ? 'bg-white text-[#181816] shadow-xs'
                    : 'text-[#57534E] hover:text-[#181816]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden divide-y divide-[#E2DFD7]">
          {filteredMilestones.map((ms) => (
            <div
              key={ms.id}
              className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
            >
              <div className="md:col-span-2 flex items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-[#181816]">{ms.year}</span>
                <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                <span className={ms.episodeId === 'ep-03' ? 'text-[#14532D] font-medium' : 'text-[#6B675E]'}>
                  {ms.episodeNumber}
                </span>
              </div>
              <div className="md:col-span-4 font-serif text-base font-semibold text-[#181816]">
                {ms.title}
              </div>
              <div className="md:col-span-4 text-sm text-[#57534E]">
                {ms.summary}
              </div>
              <div className="md:col-span-2 text-xs text-[#78716C] md:text-right">
                {ms.episodeId === 'ep-01' ? (
                  <button
                    type="button"
                    onClick={onOpenEpisode1}
                    className="text-[#14532D] font-medium hover:underline underline-offset-4 cursor-pointer"
                  >
                    Open Ep. 01
                  </button>
                ) : ms.episodeId === 'ep-02' ? (
                  <button
                    type="button"
                    onClick={onOpenEpisode2}
                    className="text-[#14532D] font-medium hover:underline underline-offset-4 cursor-pointer"
                  >
                    Open Ep. 02
                  </button>
                ) : ms.episodeId === 'ep-03' ? (
                  <button
                    type="button"
                    onClick={() => onOpenEpisode3(0)}
                    className="text-[#14532D] font-medium hover:underline underline-offset-4 cursor-pointer"
                  >
                    Open Ep. 03
                  </button>
                ) : (
                  <span>{ms.location}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
