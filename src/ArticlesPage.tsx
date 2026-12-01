import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, User } from 'lucide-react';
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
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-12 relative z-10 overflow-x-hidden formal-page-enter">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 shadow-2xs transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-emerald-600" />
          <span>Back to Home</span>
        </button>

        <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
          Articles
        </h1>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <DotLoader size="lg" color="emerald" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-800">No articles published yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => onOpenArticle(article)}
              className="group text-left min-w-0 break-words rounded-2xl bg-white border border-slate-200/90 hover:border-emerald-400 p-5 sm:p-6 transition-all duration-200 hover:shadow-md cursor-pointer flex flex-col justify-between gap-3"
            >
              <h2 className="text-base sm:text-[17px] font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug break-words">
                {article.title}
              </h2>

              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium pt-1">
                <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{article.author}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
