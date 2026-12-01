import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, Feather } from 'lucide-react';
import { ClubArticle } from './types';
import { getCachedArticles, subscribeToArticles } from './services/firebase';
import DotLoader from './components/DotLoader';

interface ArticlesPageProps {
  onBack: () => void;
  onOpenArticle: (article: ClubArticle) => void;
}

interface CardPalette {
  topBar: string;
  surface: string;
  border: string;
  glow: string;
  indexText: string;
  titleHover: string;
  authorIcon: string;
  authorText: string;
  actionText: string;
  divider: string;
}

const CARD_PALETTES: CardPalette[] = [
  {
    topBar: 'from-emerald-500 via-teal-500 to-cyan-500',
    surface: 'from-emerald-50/90 via-teal-50/45 to-white',
    border: 'border-emerald-200/80 hover:border-emerald-400',
    glow: 'bg-emerald-400/15',
    indexText: 'text-emerald-700',
    titleHover: 'group-hover:text-emerald-800',
    authorIcon: 'text-emerald-600',
    authorText: 'text-emerald-950',
    actionText: 'text-emerald-700',
    divider: 'border-emerald-200/60',
  },
  {
    topBar: 'from-blue-500 via-indigo-500 to-violet-500',
    surface: 'from-blue-50/90 via-indigo-50/45 to-white',
    border: 'border-indigo-200/80 hover:border-indigo-400',
    glow: 'bg-indigo-400/15',
    indexText: 'text-indigo-700',
    titleHover: 'group-hover:text-indigo-800',
    authorIcon: 'text-indigo-600',
    authorText: 'text-indigo-950',
    actionText: 'text-indigo-700',
    divider: 'border-indigo-200/60',
  },
  {
    topBar: 'from-amber-500 via-orange-500 to-rose-500',
    surface: 'from-amber-50/90 via-orange-50/45 to-white',
    border: 'border-amber-200/80 hover:border-orange-400',
    glow: 'bg-amber-400/15',
    indexText: 'text-amber-800',
    titleHover: 'group-hover:text-orange-800',
    authorIcon: 'text-orange-600',
    authorText: 'text-amber-950',
    actionText: 'text-orange-700',
    divider: 'border-amber-200/60',
  },
  {
    topBar: 'from-violet-500 via-purple-500 to-fuchsia-500',
    surface: 'from-violet-50/90 via-fuchsia-50/40 to-white',
    border: 'border-violet-200/80 hover:border-violet-400',
    glow: 'bg-fuchsia-400/15',
    indexText: 'text-violet-700',
    titleHover: 'group-hover:text-violet-800',
    authorIcon: 'text-violet-600',
    authorText: 'text-violet-950',
    actionText: 'text-violet-700',
    divider: 'border-violet-200/60',
  },
  {
    topBar: 'from-rose-500 via-pink-500 to-orange-400',
    surface: 'from-rose-50/90 via-pink-50/45 to-white',
    border: 'border-rose-200/80 hover:border-rose-400',
    glow: 'bg-rose-400/15',
    indexText: 'text-rose-700',
    titleHover: 'group-hover:text-rose-800',
    authorIcon: 'text-rose-600',
    authorText: 'text-rose-950',
    actionText: 'text-rose-700',
    divider: 'border-rose-200/60',
  },
  {
    topBar: 'from-cyan-500 via-sky-500 to-blue-500',
    surface: 'from-cyan-50/90 via-sky-50/45 to-white',
    border: 'border-cyan-200/80 hover:border-sky-400',
    glow: 'bg-sky-400/15',
    indexText: 'text-cyan-700',
    titleHover: 'group-hover:text-cyan-800',
    authorIcon: 'text-cyan-600',
    authorText: 'text-cyan-950',
    actionText: 'text-cyan-700',
    divider: 'border-cyan-200/60',
  },
];

export default function ArticlesPage({ onBack, onOpenArticle }: ArticlesPageProps) {
  const [articles, setArticles] = useState<ClubArticle[]>(() => getCachedArticles());
  const [loading, setLoading] = useState(() => getCachedArticles().length === 0);

  useEffect(() => {
    const unsubscribe = subscribeToArticles((liveArticles) => {
      setArticles(liveArticles);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-14 relative z-10 overflow-x-hidden formal-page-enter">
      {/* Top Action */}
      <div className="mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/95 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-xs font-semibold border border-slate-200/90 hover:border-emerald-300 shadow-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Colorful Editorial Header Banner */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-700 p-6 sm:p-8 mb-8 text-white shadow-lg shadow-emerald-900/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-amber-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-12 w-64 h-64 rounded-full bg-cyan-300/25 blur-3xl"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-100 mb-1.5">
              NGDC Science Club Publications
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              Articles
            </h1>
          </div>

          {!loading && articles.length > 0 && (
            <div className="text-xs sm:text-sm font-medium text-emerald-50/95 font-mono tabular-nums shrink-0">
              {articles.length} {articles.length === 1 ? 'Publication' : 'Publications'}
            </div>
          )}
        </div>
      </header>

      {/* Articles Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <DotLoader size="lg" color="emerald" />
          <p className="text-xs font-medium text-slate-600">Loading articles...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="relative overflow-hidden text-center py-16 bg-gradient-to-br from-emerald-50/80 via-white to-indigo-50/80 rounded-3xl border border-emerald-200/80 p-8 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-slate-900">No articles published yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {articles.map((article, idx) => {
            const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
            const indexLabel = String(idx + 1).padStart(2, '0');

            return (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className={`group relative overflow-hidden text-left min-w-0 break-words rounded-2xl bg-gradient-to-br ${palette.surface} border ${palette.border} shadow-xs hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
              >
                {/* Colorful Top Gradient Strip */}
                <div
                  aria-hidden="true"
                  className={`h-1.5 w-full bg-gradient-to-r ${palette.topBar} shrink-0`}
                />

                {/* Subtle Ambient Corner Color Accent */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full ${palette.glow} blur-2xl opacity-70 group-hover:opacity-100 transition-opacity duration-200`}
                />

                <div className="relative p-5 sm:p-6 flex flex-col justify-between flex-1 gap-5 w-full min-w-0">
                  <div className="min-w-0 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-xs font-bold font-mono tabular-nums ${palette.indexText}`}
                      >
                        {indexLabel}
                      </span>
                      <ArrowUpRight
                        className={`w-4 h-4 ${palette.actionText} opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0`}
                      />
                    </div>

                    <h2
                      className={`text-lg sm:text-[19px] font-bold text-slate-900 ${palette.titleHover} transition-colors duration-200 leading-snug break-words [text-wrap:balance]`}
                    >
                      {article.title}
                    </h2>
                  </div>

                  <div
                    className={`pt-3.5 border-t ${palette.divider} flex items-center justify-between gap-3 min-w-0`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Feather className={`w-3.5 h-3.5 ${palette.authorIcon} shrink-0`} />
                      <span className={`text-xs sm:text-[13px] font-semibold ${palette.authorText} truncate`}>
                        {article.author}
                      </span>
                    </div>

                    <span className={`text-xs font-semibold ${palette.actionText} shrink-0 whitespace-nowrap`}>
                      Read Article
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
