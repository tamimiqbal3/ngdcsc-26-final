import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Feather } from 'lucide-react';
import { ClubArticle } from './types';
import { getCachedArticles, subscribeToArticles } from './services/firebase';
import DotLoader from './components/DotLoader';

interface ArticlesPageProps {
  onBack: () => void;
  onOpenArticle: (article: ClubArticle) => void;
}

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
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 shadow-2xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-emerald-600" />
          <span>Back to Home</span>
        </button>

        {!loading && articles.length > 0 && (
          <span className="text-xs font-medium text-slate-600 font-mono tabular-nums">
            {articles.length} {articles.length === 1 ? 'Article' : 'Articles'}
          </span>
        )}
      </div>

      {/* Formal Institutional Header */}
      <header className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 mb-6 shadow-xs">
        <p className="text-xs font-semibold text-emerald-700 mb-1.5">
          NGDC Science Club · Academic Archive
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
          Articles &amp; Publications
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2 max-w-2xl">
          Scientific essays, research briefs, and student publications curated by NGDC Science Club. Select any title below to read the full PDF directly.
        </p>
      </header>

      {/* Formal Articles Directory */}
      {loading ? (
        <div className="py-20 text-center">
          <DotLoader size="lg" color="emerald" className="mx-auto mb-3" />
          <p className="text-xs font-medium text-slate-600">Loading articles...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
          <BookOpen className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-800">No articles published yet</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs divide-y divide-slate-100 overflow-hidden">
          {articles.map((article, idx) => {
            const indexLabel = String(idx + 1).padStart(2, '0');
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className="group w-full text-left px-5 py-5 sm:px-7 sm:py-6 hover:bg-slate-50/90 transition-colors duration-150 cursor-pointer flex items-center justify-between gap-4 sm:gap-6 focus-visible:outline-none focus-visible:bg-emerald-50/40"
              >
                <div className="flex items-start gap-4 sm:gap-5 min-w-0 flex-1">
                  <span className="text-xs font-semibold font-mono tabular-nums text-slate-400 group-hover:text-emerald-700 transition-colors pt-1 shrink-0">
                    {indexLabel}
                  </span>

                  <div className="min-w-0 space-y-1.5">
                    <h2 className="text-base sm:text-[17px] font-bold text-slate-900 group-hover:text-emerald-800 transition-colors leading-snug break-words [text-wrap:balance]">
                      {article.title}
                    </h2>

                    <div className="flex items-center gap-2 text-xs text-slate-600 font-medium min-w-0">
                      <Feather className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{article.author}</span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:text-emerald-800 shrink-0 whitespace-nowrap">
                  <span className="hidden sm:inline">Read Article</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
