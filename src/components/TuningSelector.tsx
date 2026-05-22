/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ConversionOptions, TuningPresetId, ConversionMethod, AppLanguage } from '../types';
import { translations } from '../data/translations';
import { Activity, Disc, Zap, Sliders, Settings } from 'lucide-react';

interface TuningSelectorProps {
  options: ConversionOptions;
  setOptions: React.Dispatch<React.SetStateAction<ConversionOptions>>;
  lang: AppLanguage;
}

export default function TuningSelector({
  options,
  setOptions,
  lang,
}: TuningSelectorProps) {
  const t = translations[lang];

  const presets = [
    {
      id: '432hz' as TuningPresetId,
      name: t.preset432,
      freq: 432,
      desc: t.tuningDesc432,
      badge: 'Earth / Verdian'
    },
    {
      id: '528hz' as TuningPresetId,
      name: t.preset528,
      freq: 528,
      desc: t.tuningDesc528,
      badge: 'Love / DNA'
    },
    {
      id: 'custom' as TuningPresetId,
      name: t.presetCustom,
      freq: options.customFrequency,
      desc: t.tuningDescCustom,
      badge: 'Custom Offset'
    }
  ];

  const handlePresetSelect = (presetId: TuningPresetId) => {
    let freq = options.customFrequency;
    if (presetId === '432hz') freq = 432;
    if (presetId === '528hz') freq = 528;
    
    setOptions(prev => ({
      ...prev,
      presetId,
      customFrequency: freq
    }));
  };

  const handleFreqChange = (newFreq: number) => {
    setOptions(prev => ({
      ...prev,
      customFrequency: Math.max(380, Math.min(600, newFreq))
    }));
  };

  const handleMethodSelect = (method: ConversionMethod) => {
    setOptions(prev => ({ ...prev, method }));
  };

  const handleBitrateSelect = (bitrate: number) => {
    setOptions(prev => ({ ...prev, mp3Bitrate: bitrate as any }));
  };

  return (
    <div className="space-y-6">
      {/* Tuning Presets Card Group */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-500" />
          {t.tuningPreset}
        </label>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {presets.map(p => {
            const isSelected = options.presetId === p.id;
            return (
              <button
                key={p.id}
                id={`preset_btn_${p.id}`}
                onClick={() => handlePresetSelect(p.id)}
                className={`relative overflow-hidden rounded-xl p-4 text-right flex flex-col justify-between border transition-all text-slate-100 ${
                  lang === 'ar' ? 'text-right' : 'text-left'
                } ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500 shadow-md shadow-amber-500/5'
                    : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                }`}
                style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
              >
                {/* Visual Glow Indicator */}
                {isSelected && (
                  <div className="absolute top-0 right-0 w-12 h-12 bg-amber-500/20 rounded-full blur-xl animate-pulse"></div>
                )}
                
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/5 border border-amber-500/10 px-2 py-0.5 rounded-full">
                      {p.badge}
                    </span>
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                      isSelected ? 'border-amber-500 bg-amber-500' : 'border-slate-700'
                    }`}>
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-slate-950"></div>}
                    </div>
                  </div>
                  <h4 className="font-bold text-sm text-slate-200 mt-2">{p.name}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-normal">{p.desc}</p>
                </div>

                <div className="flex items-baseline gap-1 mt-4 border-t border-slate-800/40 pt-3">
                  <span className="text-2xl font-black font-mono tracking-tight text-white">
                    {p.id === 'custom' ? options.customFrequency : p.freq}
                  </span>
                  <span className="text-xs text-slate-400 font-bold uppercase">Hz</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Slider Indicator - render if Custom preset active */}
      {options.presetId === 'custom' && (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 space-y-3 animate-fade-in" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-400">
              {t.customTuningLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom_freq_input"
                type="number"
                min="380"
                max="600"
                step="1"
                value={options.customFrequency}
                onChange={(e) => handleFreqChange(parseInt(e.target.value) || 432)}
                className="w-16 text-center font-mono font-bold text-sm bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-amber-500 focus:outline-none focus:border-amber-500"
              />
              <span className="text-xs text-slate-500 uppercase font-mono">Hz</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-slate-500 font-mono">380Hz</span>
            <input
              id="custom_freq_slider"
              type="range"
              min="380"
              max="600"
              step="1"
              value={options.customFrequency}
              onChange={(e) => handleFreqChange(parseInt(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <span className="text-[10px] text-slate-500 font-mono">600Hz</span>
          </div>
        </div>
      )}

      {/* Conversion Options Selection (Resampling vs Pitch Shift) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
        <div className="space-y-3">
          <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <Disc className="w-4 h-4 text-amber-500" />
            {t.convertMethod}
          </label>
          <div className="flex flex-col gap-2.5">
            {/* Resample option button */}
            <button
              id="method_btn_resample"
              onClick={() => handleMethodSelect('resample')}
              className={`w-full text-right p-4 rounded-xl border flex gap-3 transition-all ${
                lang === 'ar' ? 'flex-row' : 'flex-row-reverse text-left'
              } ${
                options.method === 'resample'
                  ? 'bg-amber-500/5 border-amber-500/65 shadow-inner'
                  : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/80'
              }`}
            >
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-200">{t.resampleTitle}</span>
                  {options.method === 'resample' && (
                    <span className="text-[10px] font-mono text-amber-500 bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">
                      Studio-Grade
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-normal font-normal">
                  {t.resampleDesc}
                </p>
              </div>
              <div className="mt-1 shrink-0">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  options.method === 'resample' ? 'border-amber-500' : 'border-slate-700'
                }`}>
                  {options.method === 'resample' && <div className="w-2 h-2 rounded-full bg-amber-500"></div>}
                </div>
              </div>
            </button>

            {/* Pitch Shift option button */}
            <button
              id="method_btn_pitchShift"
              onClick={() => handleMethodSelect('pitchShift')}
              className={`w-full text-right p-4 rounded-xl border flex gap-3 transition-all ${
                lang === 'ar' ? 'flex-row' : 'flex-row-reverse text-left'
              } ${
                options.method === 'pitchShift'
                  ? 'bg-amber-500/5 border-amber-500/65 shadow-inner'
                  : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/80'
              }`}
            >
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-200">{t.pitchShiftTitle}</span>
                  {options.method === 'pitchShift' && (
                    <span className="text-[10px] font-mono text-sky-400 bg-sky-400/5 px-2 py-0.5 rounded border border-sky-400/10">
                      Length-lock
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-normal font-normal">
                  {t.pitchShiftDesc}
                </p>
              </div>
              <div className="mt-1 shrink-0">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  options.method === 'pitchShift' ? 'border-amber-500' : 'border-slate-700'
                }`}>
                  {options.method === 'pitchShift' && <div className="w-2 h-2 rounded-full bg-amber-500"></div>}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Quality Settings / MP3 bitrate */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-500" />
            {t.bitrate}
          </label>
          
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-4 h-[calc(100%-2rem)] flex flex-col justify-center">
            <div className="grid grid-cols-4 gap-2">
              {[128, 192, 256, 320].map(bitrate => {
                const isSelected = options.mp3Bitrate === bitrate;
                return (
                  <button
                    key={bitrate}
                    id={`bitrate_btn_${bitrate}`}
                    onClick={() => handleBitrateSelect(bitrate)}
                    className={`p-2.5 rounded-xl border text-center font-mono text-xs font-bold transition-all relative ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-extrabold shadow-sm shadow-amber-500/5'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <div>{bitrate}</div>
                    <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Kbps</div>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed font-normal">
              {lang === 'ar'
                ? 'ملاحظة: الجودة القياسية للاستماع اليومي هي 192Kbps. جودة 320Kbps تمثل الدقة السمعية الكاملة فائقة النقاوة (HQ).'
                : 'Note: 192Kbps is hi-fi standard. 320Kbps offers studio-master grade clarity, consuming slightly larger download file size.'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
