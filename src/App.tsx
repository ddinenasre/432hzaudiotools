/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Header from './components/Header';
import FileUploader from './components/FileUploader';
import TuningSelector from './components/TuningSelector';
import AudioPlayer from './components/AudioPlayer';
import { ConversionOptions, AudioFileState, AppLanguage } from './types';
import { translations } from './data/translations';
import { changePitchByResampling, changePitchWithConstantTempo, audioBufferToWav, audioBufferToMp3 } from './utils/audioConverter';
import { Sparkles, ArrowRight, Download, RefreshCw, Cpu, CheckCircle } from 'lucide-react';

export default function App() {
  const [lang, setLang] = useState<AppLanguage>('ar');
  const t = translations[lang];

  // Options State
  const [options, setOptions] = useState<ConversionOptions>({
    presetId: '432hz',
    customFrequency: 432,
    method: 'resample',
    mp3Bitrate: 192,
  });

  // Audio Processing State
  const [fileState, setFileState] = useState<AudioFileState>({
    originalFile: null,
    originalBuffer: null,
    convertedBuffer: null,
    metadata: null,
    isProcessing: false,
    progress: 0,
    error: null,
  });

  // Export Progress Tracker
  const [exportState, setExportState] = useState<{
    isExporting: boolean;
    progress: number;
    format: 'mp3' | 'wav' | null;
  }>({
    isExporting: false,
    progress: 0,
    format: null,
  });

  const handleFileSelect = (file: File, decodedBuffer: AudioBuffer) => {
    setFileState({
      originalFile: file,
      originalBuffer: decodedBuffer,
      convertedBuffer: null, // clear previous conversion
      metadata: {
        name: file.name,
        size: file.size,
        duration: decodedBuffer.duration,
        type: file.type,
        // Extend metadata for display:
        channels: decodedBuffer.numberOfChannels,
        sampleRate: decodedBuffer.sampleRate,
      } as any,
      isProcessing: false,
      progress: 0,
      error: null,
    });
  };

  const handleClear = () => {
    setFileState({
      originalFile: null,
      originalBuffer: null,
      convertedBuffer: null,
      metadata: null,
      isProcessing: false,
      progress: 0,
      error: null,
    });
    setExportState({
      isExporting: false,
      progress: 0,
      format: null,
    });
  };

  const targetFrequency = options.presetId === 'custom' ? options.customFrequency : (options.presetId === '528hz' ? 528 : 432);

  const startConversion = async () => {
    if (!fileState.originalBuffer) {
      setFileState(prev => ({ ...prev, error: t.selectFileError }));
      return;
    }

    setFileState(prev => ({
      ...prev,
      isProcessing: true,
      progress: 0,
      error: null,
      convertedBuffer: null,
    }));

    // Pause briefly to allow the UI progress spinner to mount cleanly
    await new Promise(resolve => setTimeout(resolve, 300));

    try {
      let resultBuffer: AudioBuffer;

      if (options.method === 'resample') {
        // High fidelity resample formula (pro-resampling is mathematically instantaneous under standard OfflineCtx)
        setFileState(prev => ({ ...prev, progress: 40 }));
        resultBuffer = await changePitchByResampling(
          fileState.originalBuffer,
          targetFrequency,
          440
        );
        setFileState(prev => ({ ...prev, progress: 100 }));
      } else {
        // Constant tempo Overlap-add algorithm
        resultBuffer = changePitchWithConstantTempo(
          fileState.originalBuffer,
          targetFrequency,
          440,
          (progress) => {
            setFileState(prev => ({ ...prev, progress }));
          }
        );
      }

      setFileState(prev => ({
        ...prev,
        convertedBuffer: resultBuffer,
        isProcessing: false,
        progress: 100,
      }));
    } catch (err) {
      console.error(err);
      setFileState(prev => ({
        ...prev,
        isProcessing: false,
        error: t.processingError,
      }));
    }
  };

  // WAV Download Trigger
  const downloadWav = () => {
    if (!fileState.convertedBuffer) return;

    setExportState({ isExporting: true, progress: 0, format: 'wav' });
    
    setTimeout(() => {
      try {
        setExportState(prev => ({ ...prev, progress: 50 }));
        const wavArray = audioBufferToWav(fileState.convertedBuffer);
        setExportState(prev => ({ ...prev, progress: 100 }));
        
        const blob = new Blob([wavArray], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        
        const originalName = fileState.originalFile?.name || 'audio';
        const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `${nameWithoutExt}_${targetFrequency}Hz_Harmonic.wav`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error(err);
      } finally {
        setExportState({ isExporting: false, progress: 0, format: null });
      }
    }, 150);
  };

  // MP3 Download Trigger with sequential progressive feedback
  const downloadMp3 = () => {
    if (!fileState.convertedBuffer) return;

    setExportState({ isExporting: true, progress: 0, format: 'mp3' });
    
    // timeout so progress bar displays instantly
    setTimeout(() => {
      try {
        const mp3Blob = audioBufferToMp3(
          fileState.convertedBuffer,
          options.mp3Bitrate,
          (prog) => {
            setExportState(prev => ({ ...prev, progress: prog }));
          }
        );

        const url = URL.createObjectURL(mp3Blob);
        const originalName = fileState.originalFile?.name || 'audio';
        const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `${nameWithoutExt}_${targetFrequency}Hz_Harmonic.mp3`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error(err);
      } finally {
        setTimeout(() => {
          setExportState({ isExporting: false, progress: 0, format: null });
        }, 300);
      }
    }, 150);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 select-none pb-12">
      {/* Background Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none z-0"></div>

      <Header lang={lang} setLang={setLang} />

      {/* Main Core View Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative z-10">
        
        {/* Pitch Hero Callout */}
        <div className="text-center space-y-3 py-4 max-w-2xl mx-auto" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/5 text-amber-500 text-[10px] font-bold uppercase tracking-wider animate-bounce">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'معالجة محلية 100% بدون سحابة' : 'Private Local Conversion Node'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            {lang === 'ar' ? (
              <>
                حوّل نغماتك إلى تردد <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-500">432 هرتز الشافي</span>
              </>
            ) : (
              <>
                Elevate to the Harmonics of <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-500">432Hz Sound Waves</span>
              </>
            )}
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {/* Action Containers animated via Framer Motion */}
        <div className="grid grid-cols-1 gap-6">
          <AnimatePresence mode="wait">
            {/* STEP 1: Uploading standard file */}
            <motion.div
              layout
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="bg-slate-900/45 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl"
            >
              <FileUploader
                originalFile={fileState.originalFile}
                metadata={fileState.metadata}
                onFileSelect={handleFileSelect}
                onClear={handleClear}
                lang={lang}
                isProcessing={fileState.isProcessing}
              />

              {/* Configure Presets & Frequency Adjuster - displayed only if track uploaded */}
              {fileState.metadata && !fileState.convertedBuffer && !fileState.isProcessing && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ duration: 0.35 }}
                  className="space-y-6 pt-2 border-t border-slate-800/50"
                >
                  <TuningSelector
                    options={options}
                    setOptions={setOptions}
                    lang={lang}
                  />

                  {/* Processing triggers */}
                  <div className="flex justify-end pt-3">
                    <button
                      id="convert_action_btn"
                      onClick={startConversion}
                      className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-bold hover:from-amber-600 hover:to-yellow-600 transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/10 scale-100 hover:scale-[1.01]"
                    >
                      <Cpu className="w-5 h-5 shrink-0" />
                      <span>{t.convertBtn}</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Processing Progress Overlay */}
              {fileState.isProcessing && (
                <div className="py-12 flex flex-col items-center justify-center space-y-4" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
                  <div className="relative flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-amber-500 animate-spin"></div>
                    <span className="absolute inset-x-0 text-center font-mono font-bold text-xs text-amber-500">
                      {fileState.progress}%
                    </span>
                  </div>
                  <div className="text-center space-y-1">
                    <h4 className="text-sm font-bold text-slate-100">
                      {t.converting.replace('{progress}', fileState.progress.toString())}
                    </h4>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">
                      {options.method === 'resample' ? 'Pristine Resampling Matrix' : 'Granular Grain Modulation'}
                    </p>
                  </div>
                  {/* Progress bar container */}
                  <div className="w-full max-w-md h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800/40">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full transition-all duration-300"
                      style={{ width: `${fileState.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* STEP 2: Converted State (Player comparison & Multiple format download triggers) */}
          <AnimatePresence>
            {fileState.convertedBuffer && !fileState.isProcessing && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 10 }}
                transition={{ duration: 0.4 }}
                className="space-y-6"
              >
                {/* Visual A/B Player */}
                <AudioPlayer
                  originalBuffer={fileState.originalBuffer!}
                  convertedBuffer={fileState.convertedBuffer}
                  tuningFreq={targetFrequency}
                  lang={lang}
                />

                {/* Formats Export Bento Panel */}
                <div className="bg-slate-900/45 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 sm:p-8 space-y-6 relative overflow-hidden" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
                  <div className="absolute -top-12 -left-12 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>
                  
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/60 pb-5">
                    <div className="space-y-1">
                      <span className="text-xs uppercase tracking-wider font-mono font-semibold text-amber-500">
                        {t.success}
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-100 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        {t.exportSection}
                      </h3>
                    </div>

                    <button
                      id="reset_converter_btn"
                      onClick={handleClear}
                      className="text-xs font-semibold px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300 flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4 animate-spin" style={{ animationDuration: '12s' }} />
                      <span>{t.reset}</span>
                    </button>
                  </div>

                  {/* Rendering / Export Quality Progress */}
                  {exportState.isExporting && (
                    <div className="p-4 rounded-xl border border-amber-500/10 bg-amber-505/5 space-y-3 animate-pulse">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-amber-400">
                          {t.saving.replace('{progress}', exportState.progress.toString())}
                        </span>
                        <span className="font-mono text-slate-500">
                          Format: {exportState.format?.toUpperCase()}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-300"
                          style={{ width: `${exportState.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Download Action Presets */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* DOWNLOAD WAV Card */}
                    <button
                      id="download_wav_btn"
                      onClick={downloadWav}
                      disabled={exportState.isExporting}
                      className="flex items-center justify-between p-5 rounded-2xl border border-slate-800 bg-slate-950/70 hover:bg-slate-900 hover:border-amber-500/40 text-right group transition-all text-slate-100 disabled:opacity-50"
                      style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
                    >
                      <div className="space-y-1 pr-1 pl-4">
                        <h4 className="font-extrabold text-sm group-hover:text-amber-400 transition-colors">
                          {lang === 'ar' ? 'تنزيل صيغة WAV عالية الجودة' : 'Save Lossless WAV File'}
                        </h4>
                        <p className="text-xs text-slate-400 leading-normal font-normal">
                          {t.saveAsWav}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-amber-500/5 group-hover:bg-amber-500/10 border border-amber-500/15 group-hover:border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 transition-colors">
                        <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* DOWNLOAD MP3 Card */}
                    <button
                      id="download_mp3_btn"
                      onClick={downloadMp3}
                      disabled={exportState.isExporting}
                      className="flex items-center justify-between p-5 rounded-2xl border border-slate-800 bg-slate-950/70 hover:bg-slate-900 hover:border-amber-500/40 text-right group transition-all text-slate-100 disabled:opacity-50"
                      style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
                    >
                      <div className="space-y-1 pr-1 pl-4">
                        <h4 className="font-extrabold text-sm group-hover:text-amber-400 transition-colors">
                          {lang === 'ar' ? 'تنزيل صيغة MP3 مضغوطة' : 'Save Compact MP3 File'}
                        </h4>
                        <p className="text-xs text-slate-400 leading-normal font-normal">
                          {t.saveAsMp3.replace('{bitrate}', options.mp3Bitrate.toString())}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-amber-500/5 group-hover:bg-amber-500/10 border border-amber-500/15 group-hover:border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 transition-colors">
                        <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
                      </div>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Educational Bento Panel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
            <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 md:col-span-2 space-y-2">
              <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                {t.howItWorks}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-normal">
                {t.howItWorksText}
              </p>
            </div>

            <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-slate-200">
                  {lang === 'ar' ? 'تناسق الأبعاد السمعية' : 'Dimensional Congruence'}
                </h4>
                <p className="text-xs text-slate-400 leading-normal font-normal">
                  {lang === 'ar' 
                    ? 'يتبع التردد 432Hz نمطاً هندسياً يتيح للموجة الصوتية الارتداد بشكل متماثل ودون تداخلات مسببة للصداع السمعي.'
                    : 'A=432Hz is computationally derived using strict physical geometric ratios, avoiding aggressive frequency peaks.'
                  }
                </p>
              </div>
              <div className="text-[10px] font-mono font-bold text-amber-500 text-left bg-amber-500/5 border border-amber-500/10 px-2 py-1 rounded inline-block w-fit" style={{ direction: 'ltr' }}>
                f_target = f_source * (432 / 440)
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
