import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react';
import {
  EPISODE_1_CHAPTERS,
  extractYouTubeVideoId,
  SERIES_EPISODES,
} from '../data/series';

interface Episode12ViewProps {
  episodeId: 'ep-01' | 'ep-02';
  youtubeUrl: string;
  onSaveYoutubeUrl: (episodeId: 'ep-01' | 'ep-02', url: string) => void;
  onBackToHub: () => void;
  onOpenEpisode2: () => void;
  onOpenEpisode3: () => void;
}

export const Episode12View: React.FC<Episode12ViewProps> = ({
  episodeId,
  youtubeUrl,
  onSaveYoutubeUrl,
  onBackToHub,
  onOpenEpisode2,
  onOpenEpisode3,
}) => {
  const episode = SERIES_EPISODES.find((e) => e.id === episodeId)!;
  const [startSec, setStartSec] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [urlInput, setUrlInput] = useState(youtubeUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const videoId = extractYouTubeVideoId(youtubeUrl);
  const embedSrc = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?start=${Math.max(
        0,
        Math.floor(startSec)
      )}&autoplay=${autoplay ? 1 : 0}&rel=0&modestbranding=1`
    : null;

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onSaveYoutubeUrl(episodeId, '');
      setUrlError(null);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2400);
      return;
    }
    const parsed = extractYouTubeVideoId(trimmed);
    if (!parsed) {
      setUrlError('Please enter a valid YouTube link (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).');
      return;
    }
    onSaveYoutubeUrl(episodeId, `https://www.youtube.com/watch?v=${parsed}`);
    setUrlError(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div className="py-10 sm:py-14 space-y-10">
      {/* Breadcrumb & title */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#181816] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Series Hub
        </button>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#6B675E]">
          <span className="text-[#14532D] font-medium">{episode.numberLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{episode.eraLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{episode.runtimeLabel}</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#181816] max-w-3xl text-balance">
          {episode.title}
        </h1>
        <p className="text-base text-[#57534E] max-w-2xl leading-relaxed">
          {episode.summary}
        </p>
      </div>

      {/* Screening frame */}
      <section className="bg-white border border-[#E2DFD7] rounded-xl overflow-hidden">
        {embedSrc ? (
          <div className="aspect-video w-full bg-[#121312]">
            <iframe
              key={`${videoId}-${startSec}-${autoplay ? 1 : 0}`}
              src={embedSrc}
              title={episode.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative aspect-video w-full bg-[#181816] overflow-hidden">
            <img
              src={episode.coverSrc}
              alt={episode.coverAlt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
              <p className="font-mono text-xs text-[#E6B87A]">
                {episode.numberLabel} · {episode.eraLabel}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold mt-2 max-w-xl">
                Paste your YouTube URL below to embed {episode.numberLabel}
              </h2>
              <p className="text-sm text-white/80 mt-2 max-w-md">
                Once published on YouTube, link the video below to play it right inside this screening room.
              </p>
            </div>
          </div>
        )}

        {/* Episode 01 chapter quick-jumps */}
        {episodeId === 'ep-01' && videoId && (
          <div className="px-6 py-4 border-t border-[#E2DFD7] bg-[#FAF9F7] flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs text-[#6B675E]">Jump to chapter:</span>
            {EPISODE_1_CHAPTERS.map((ch) => (
              <button
                key={ch.label}
                type="button"
                onClick={() => {
                  setStartSec(ch.startSec);
                  setAutoplay(true);
                }}
                className={`text-xs transition-colors cursor-pointer ${
                  startSec === ch.startSec
                    ? 'text-[#14532D] font-semibold underline underline-offset-4'
                    : 'text-[#57534E] hover:text-[#181816]'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>
        )}

        {/* YouTube URL Embed Manager */}
        <form
          onSubmit={handleSaveUrl}
          className="px-6 py-4 border-t border-[#E2DFD7] bg-white space-y-2"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <label
              htmlFor="episode-yt-input"
              className="text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0"
            >
              YouTube Video Link:
            </label>
            <input
              id="episode-yt-input"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setUrlError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="flex-1 px-3 py-1.5 text-xs font-mono text-[#181816] bg-[#FAF9F7] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#181816]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#181816] text-white text-xs font-medium hover:bg-[#2F2E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            {videoId && (
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#14532D] hover:underline whitespace-nowrap shrink-0"
              >
                YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {urlError && <p className="text-xs text-[#DC2626]">{urlError}</p>}
        </form>
      </section>

      {/* Companion Summary & Next Episode Transition */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-7 bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#181816]">
            Historical Context
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            {episode.summary}
          </p>
          <p className="text-xs text-[#78716C] pt-2 border-t border-[#E2DFD7]">
            Key figures: {episode.keyFigures.join(' · ')}
          </p>
        </div>

        <div className="md:col-span-5 bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-4">
          <div className="font-mono text-xs text-[#14532D]">Continue the Series</div>
          <h3 className="font-serif text-xl font-semibold text-[#181816]">
            {episodeId === 'ep-01'
              ? 'Episode 02 & Episode 03 Ready'
              : 'Episode 03: Youth Movements & The Demand for Independence'}
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed">
            {episodeId === 'ep-01'
              ? 'Proceed to Episode 02 (1914–1929) or jump straight into Episode 03’s interactive 6-act screening room and 1080p export studio.'
              : 'Explore the 1934–1945 era with 6 bespoke archival plates, phonetic Studio Voiceover, regional press map, and 1080p YouTube export.'}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {episodeId === 'ep-01' && (
              <button
                type="button"
                onClick={onOpenEpisode2}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#181816] text-xs font-medium text-[#181816] hover:bg-[#181816] hover:text-white transition-colors cursor-pointer"
              >
                Open Episode 02
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEpisode3}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] transition-colors cursor-pointer"
            >
              Watch Episode 03
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
