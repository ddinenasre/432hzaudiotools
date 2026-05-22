/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppLanguage } from '../types';
import { translations } from '../data/translations';
import { Star, HelpCircle, X, Globe } from 'lucide-react';

interface HeaderProps {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
}

export default function Header({ lang, setLang }: HeaderProps) {
  const [showInfo, setShowInfo] = useState(false);
  const t = translations[lang];

  return (
    <>
      <header className="border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 blur-sm opacity-65 animate-pulse"></div>
              <div className="relative w-10 h-10 rounded-full bg-slate-900 border border-amber-500/50 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-500 animate-spin" style={{ animationDuration: '8s' }} />
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
                {t.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-400">
                Resampling & Phase Alignment Laboratory
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {/* Info button */}
            <button
              id="header_info_btn"
              onClick={() => setShowInfo(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-400 text-sm transition-all"
            >
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">
                {lang === 'ar' ? 'فلسفة 432Hz' : 'Tuning Info'}
              </span>
            </button>

            {/* Language Switcher */}
            <button
              id="lang_toggle"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 text-sm font-medium transition-all"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl p-6 sm:p-8">
            <button
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>

            {lang === 'ar' ? (
              <div className="space-y-4 text-right" dir="rtl">
                <h3 className="text-2xl font-bold text-amber-400 border-b border-slate-800 pb-3">
                  مقارنة الترددات: 440 هرتز ضد 432 هرتز
                </h3>
                <div className="space-y-3 text-slate-300 text-sm leading-relaxed">
                  <p>
                    <strong>تردد A=440Hz (التردد المعياري الحالي):</strong> تم تعيين هذا التردد في القرن العشرين ليكون المقياس العالمي لضبط الآلات الموسيقية. ومع ذلك، يرى الكثير من الموسيقيين ومحبي التأمل أنه ذبذب عاطفياً ومصطنع بعض الشيء، مما يزيد التوتر والضغط العقلي نظراً لعدم اتفاقه الطبيعي مع ترددات الأرض الجيوفيزيائية والرنين الكوني.
                  </p>
                  <p>
                    <strong>تردد A=432Hz (التردد الطبيعي):</strong> يُعرف أيضاً باسم ضبط فيردي. هذا التردد متناغم رياضياً مع الطبيعة وهندسة شومان للنبضات الأرضية. عندما تستمع إلى الأغاني المغناة أو المعزوفة بالذبذبة 432 هرتز، ستشعر مباشرة باسترخاء أعمق، حيث يهتز الصوت بمرونة وسلاسة أكبر داخل تجاويف الجسد ومراكز الوعي.
                  </p>
                  <p className="bg-amber-500/5 rounded-lg border border-amber-500/20 p-3 text-amber-400">
                    <strong>طرق التحويل المتوفرة في التطبيق:</strong>
                    <br />
                    • <strong>إعادة العينات (Resampling)</strong>: يشبه إبطاء قرص الفينيل التناظري. هذه هي أروع طريقة بلا فقدان في الجودة ومعادلتها متوازنة بنسبة 100% لأنها لا تدمج أي معالجات رقمية مسببة للرنين الزائف.
                    <br />
                    • <strong>الحفاظ على السرعة (Pitch Shift)</strong>: يحافظ على إيقاع الأغنية والسرعة كما هي بإضافة تقاطعات وإعادة تجميع النتوءات الصوتية، وهو ممتاز لأغاني الرقص والإيقاعات السريعة ولكنه قد يحتوي تفاصيل رقمية مجهرية.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-left" dir="ltr">
                <h3 className="text-2xl font-bold text-amber-400 border-b border-slate-800 pb-3">
                  The Science & Philosophy of 432Hz
                </h3>
                <div className="space-y-3 text-slate-300 text-sm leading-relaxed">
                  <p>
                    <strong>Standard Tuning A=440Hz:</strong> Standardized in the mid-20th century as the global concert pitch. Despite its universality, many acousticians, sound healers, and meditators argue that 440Hz feels slightly aggressive, inducing implicit mental strain because it deviates from standard mathematical ratios found in biology and geophysical resonance.
                  </p>
                  <p>
                    <strong>A=432Hz (Verdi Tuning / Universe Alignment):</strong> This tuning frequency has a warmer, more balanced organic timber. Because 432Hz is a fundamental harmonic of the Earth's natural resonance (Schumann Resonance) and sacred geometry, many listeners report experiencing deeper acoustic warmth, reduced anxiety, and a feeling of centered relaxation.
                  </p>
                  <p className="bg-amber-500/5 rounded-lg border border-amber-500/20 p-3 text-amber-400">
                    <strong>Processing Modes:</strong>
                    <br />
                    • <strong>Pure Resampling (Recommended)</strong>: Slows down both speed and pitch proportionally. It mimics tape machine deck speed correction, resulting in a buttery-smooth, pristine waveform with zero digital phase anomalies.
                    <br />
                    • <strong>Constant Tempo Pitch Shifter</strong>: Retains the precise BPM and duration. Useful for electronic music or fast dance beats where tempo preservation is crucial, but utilizes granular synthesis.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowInfo(false)}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition-all"
              >
                {lang === 'ar' ? 'حسناً، فهمت' : 'I Understand'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
