import { useCallback, useEffect, useState } from 'react';
import { Episode1Monograph } from './components/Episode1Monograph';
import { Episode2Monograph } from './components/Episode2Monograph';
import { Episode3Monograph } from './components/Episode3Monograph';
import { SeriesHubView } from './components/SeriesHubView';
import { SERIES_EPISODES } from './data/series';

type SiteRoute = 'hub' | 'episode-1' | 'episode-2' | 'episode-3';

const YOUTUBE_URLS_STORAGE_KEY = 'nigeria_series_youtube_urls_v1';

function loadInitialYoutubeUrls(): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const ep of SERIES_EPISODES) {
    if (ep.defaultYoutubeUrl) defaults[ep.id] = ep.defaultYoutubeUrl;
  }
  try {
    const raw = window.localStorage.getItem(YOUTUBE_URLS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const merged: Record<string, string> = { ...defaults };
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === 'string' && val.trim().length > 0) {
        merged[key] = val;
      }
    }
    return merged;
  } catch {
    return defaults;
  }
}

function parseRouteFromHash(hash: string): SiteRoute {
  const clean = hash.toLowerCase();
  if (clean === '#hub' || clean === '#episodes' || clean === '#timeline') return 'hub';
  if (clean === '#episode-1') return 'episode-1';
  if (clean === '#episode-2') return 'episode-2';
  if (
    clean === '#episode-3' ||
    clean === '#screening' ||
    clean === '#chronicle' ||
    clean === '#geography' ||
    clean === '#dossier'
  ) {
    return 'episode-3';
  }
  // Default to the unified Series Hub showcasing Episodes 01, 02, and 03 together
  return 'hub';
}

export default function App() {
  const [route, setRoute] = useState<SiteRoute>(() =>
    typeof window !== 'undefined' ? parseRouteFromHash(window.location.hash) : 'hub'
  );
  const [youtubeUrls, setYoutubeUrls] = useState<Record<string, string>>(() =>
    typeof window !== 'undefined' ? loadInitialYoutubeUrls() : {}
  );
  const [ep3ExportSignal, setEp3ExportSignal] = useState(0);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((nextRoute: SiteRoute, sectionId?: string) => {
    setRoute(nextRoute);
    const targetHash = sectionId ? `#${sectionId}` : `#${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
    window.setTimeout(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 35);
  }, []);

  const handleSaveYoutubeUrl = useCallback((episodeId: string, url: string) => {
    setYoutubeUrls((prev) => {
      const next = { ...prev, [episodeId]: url };
      try {
        window.localStorage.setItem(YOUTUBE_URLS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota restrictions
      }
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#181816] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract matching apbservices.org */}
      <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-xs border-b border-[#E2DFD7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('hub')}
            className="font-serif text-base sm:text-lg font-semibold tracking-tight text-[#181816] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D] rounded"
          >
            Nigeria: Road to Independence
          </button>

          {/* Zone 2: 4–5 single-line contextual navigation links */}
          {route === 'episode-3' ? (
            <nav
              aria-label="Episode 03 sections"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
            >
              <button
                type="button"
                onClick={() => navigateTo('hub')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Series Hub
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-3', 'screening')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Screening
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-3', 'chronicle')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Chronicle
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-3', 'geography')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Geography
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-3', 'dossier')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dossier
              </button>
            </nav>
          ) : (
            <nav
              aria-label="Series episodes"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
            >
              <button
                type="button"
                onClick={() => navigateTo('hub')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'hub' ? 'text-[#181816] font-semibold' : 'hover:text-[#181816]'
                }`}
              >
                Series Hub
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-1')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'episode-1' ? 'text-[#181816] font-semibold' : 'hover:text-[#181816]'
                }`}
              >
                Episode 01
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-2')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'episode-2' ? 'text-[#181816] font-semibold' : 'hover:text-[#181816]'
                }`}
              >
                Episode 02
              </button>
              <button
                type="button"
                onClick={() => navigateTo('episode-3')}
                className="hover:text-[#181816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Episode 03
              </button>
            </nav>
          )}

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (route === 'episode-3') {
                  setEp3ExportSignal((n) => n + 1);
                } else {
                  navigateTo('episode-3');
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#14532D] text-[#FAF9F7] text-xs font-medium hover:bg-[#114425] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              {route === 'episode-3' ? 'Export 1080p Video' : 'Watch Episode 03'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8">
        {route === 'hub' && (
          <SeriesHubView
            youtubeUrls={youtubeUrls}
            onOpenEpisode1={() => navigateTo('episode-1')}
            onOpenEpisode2={() => navigateTo('episode-2')}
            onOpenEpisode3={() => navigateTo('episode-3')}
          />
        )}

        {route === 'episode-1' && (
          <Episode1Monograph
            youtubeUrl={youtubeUrls['ep-01'] ?? ''}
            onSaveYoutubeUrl={(url) => handleSaveYoutubeUrl('ep-01', url)}
            onOpenSeriesHub={() => navigateTo('hub')}
            onOpenEpisode2={() => navigateTo('episode-2')}
          />
        )}

        {route === 'episode-2' && (
          <Episode2Monograph
            youtubeUrl={youtubeUrls['ep-02'] ?? ''}
            onSaveYoutubeUrl={(url) => handleSaveYoutubeUrl('ep-02', url)}
            onOpenSeriesHub={() => navigateTo('hub')}
            onOpenEpisode3={() => navigateTo('episode-3')}
          />
        )}

        {route === 'episode-3' && (
          <Episode3Monograph
            youtubeUrl={youtubeUrls['ep-03'] ?? ''}
            onSaveYoutubeUrl={(url) => handleSaveYoutubeUrl('ep-03', url)}
            openExportSignal={ep3ExportSignal}
            onOpenSeriesHub={() => navigateTo('hub')}
          />
        )}
      </main>

      {/* Quiet Archival Footer */}
      <footer className="border-t border-[#E2DFD7] bg-[#FAF9F7] mt-auto">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B675E]">
          <span className="font-serif text-sm text-[#181816]">
            Nigeria: The Road to Independence (1903 – 1960)
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('hub')}
              className="hover:text-[#181816] cursor-pointer"
            >
              Series Hub
            </button>
            <button
              type="button"
              onClick={() => navigateTo('episode-1')}
              className="hover:text-[#181816] cursor-pointer"
            >
              Episode 01
            </button>
            <button
              type="button"
              onClick={() => navigateTo('episode-2')}
              className="hover:text-[#181816] cursor-pointer"
            >
              Episode 02
            </button>
            <button
              type="button"
              onClick={() => navigateTo('episode-3')}
              className="hover:text-[#181816] cursor-pointer"
            >
              Episode 03
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
