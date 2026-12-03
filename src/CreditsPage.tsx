import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SiteCreditsSetting } from './types';
import SiteCreditsSection from './components/SiteCreditsSection';

interface CreditsPageProps {
  credits: SiteCreditsSetting;
  generalSecretaryPhoto?: string | null;
  onBack: () => void;
}

export default function CreditsPage({
  credits,
  generalSecretaryPhoto,
  onBack
}: CreditsPageProps) {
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

        <span className="text-xs font-medium text-slate-500">
          NGDC Science Club
        </span>
      </div>

      {/* Formal Institutional Page Header */}
      <header className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 mb-6 shadow-xs">
        <p className="text-xs font-semibold text-emerald-700 mb-1.5">
          New Govt. Degree College, Rajshahi
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
          {credits.sectionTitle || 'Platform & Visual Identity'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2 max-w-2xl">
          Recognizing the engineering and visual design behind the official NGDC Science Club digital portal and club emblem.
        </p>
      </header>

      {/* Main Credits Card */}
      <SiteCreditsSection
        credits={credits}
        generalSecretaryPhoto={generalSecretaryPhoto}
      />
    </div>
  );
}
