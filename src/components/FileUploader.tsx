/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { AppLanguage, AudioMetadata } from '../types';
import { translations } from '../data/translations';
import { UploadCloud, Music, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { decodeAudio } from '../utils/audioConverter';

interface FileUploaderProps {
  originalFile: File | null;
  metadata: AudioMetadata | null;
  onFileSelect: (file: File, decodedBuffer: AudioBuffer) => void;
  onClear: () => void;
  lang: AppLanguage;
  isProcessing: boolean;
}

export default function FileUploader({
  originalFile,
  metadata,
  onFileSelect,
  onClear,
  lang,
  isProcessing,
}: FileUploaderProps) {
  const t = translations[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setError(null);
    if (!file) return;

    // Check size limit (e.g., 50MB for flawless browser-side allocation)
    const maxBytes = 50 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(
        lang === 'ar'
          ? 'الملف كبير جداً! الحد الأقصى المسموح به هو 50 ميجابايت لضمان سرعة معالجة المستعرض.'
          : 'File exceeds 50MB. Please use a smaller track to prevent browser memory exhaust.'
      );
      return;
    }

    try {
      setIsDecoding(true);
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const decodedBuffer = await decodeAudio(file, audioCtx);
      onFileSelect(file, decodedBuffer);
    } catch (err) {
      console.error(err);
      setError(
        lang === 'ar'
          ? 'تعذر قراءة وتفكيك الملف الصوتي. يرجى استخدام صيغة MP3 أو WAV صالحة.'
          : 'Failed to decode audio. Please ensure the file is a valid standard MP3 or WAV.'
      );
    } finally {
      setIsDecoding(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop Main Card */}
      {!metadata ? (
        <div
          id="uploader_dropzone"
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[17rem] overflow-hidden ${
            isDragActive
              ? 'border-amber-500 bg-amber-500/5 scale-[1.01]'
              : 'border-slate-800/80 bg-slate-900/10 hover:border-slate-700/80 hover:bg-slate-900/20'
          }`}
        >
          {/* Background Ambient Aura */}
          <div className="absolute -top-12 -left-12 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none"></div>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {isDecoding ? (
            <div className="space-y-4 py-6 animate-pulse" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
              <div className="w-12 h-12 rounded-full border-t-2 border-amber-500 animate-spin mx-auto"></div>
              <h4 className="text-sm font-bold text-slate-200">
                {lang === 'ar' ? 'جاري تفكيك قنوات الصوت وفحص الموجة...' : 'Decoding audio streams in browser...'}
              </h4>
              <p className="text-xs text-slate-400">
                {lang === 'ar'
                  ? 'يتم فك تشفير البيانات محلياً لحماية خصوصيتك ولأقصى جودة ونقاء.'
                  : 'Your data never leaves your device — decoding locally for absolute security.'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4 py-4" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
              <div className="relative w-14 h-14 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-500">
                <UploadCloud className="w-7 h-7" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-200">
                  {t.dragDrop}
                </h3>
                <p className="text-xs text-slate-400">
                  {t.browse}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-900/60 max-w-sm mx-auto">
                <p className="text-[10px] text-slate-500 font-medium">
                  {t.supportedFormats}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Display File Metadata Panel */
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 relative overflow-hidden" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500 shrink-0">
                <Music className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-100 truncate pr-4 max-w-xs sm:max-w-md">
                  {originalFile?.name}
                </p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {formatSize(originalFile?.size || 0)}
                </p>
              </div>
            </div>

            <button
              id="clear_file_btn"
              onClick={onClear}
              disabled={isProcessing}
              className="px-3.5 py-1.5 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-505/10 text-rose-400 text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-40"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إزالة الملف' : 'Clear Track'}</span>
            </button>
          </div>

          {/* Quick Stats Grid Dashboard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800/60">
            <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800/30">
              <span className="text-[10px] text-slate-400 font-bold block mb-1">
                {t.duration}
              </span>
              <span className="text-sm font-semibold font-mono text-slate-200">
                {formatDuration(metadata.duration)}
              </span>
            </div>
            
            <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800/30">
              <span className="text-[10px] text-slate-400 font-bold block mb-1">
                {t.size}
              </span>
              <span className="text-sm font-semibold font-mono text-slate-200">
                {formatSize(metadata.size)}
              </span>
            </div>

            <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800/30">
              <span className="text-[10px] text-slate-400 font-bold block mb-1">
                {lang === 'ar' ? 'قنوات الصوت' : 'Channels'}
              </span>
              <span className="text-sm font-semibold text-slate-200 flex items-center gap-1">
                {originalFile ? (metadata as any).channels === 2 ? t.stereo : t.mono : ''}
              </span>
            </div>

            <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800/30">
              <span className="text-[10px] text-slate-400 font-bold block mb-1">
                {t.sampleRate}
              </span>
              <span className="text-sm font-semibold font-mono text-slate-200">
                {(metadata as any).sampleRate ? `${((metadata as any).sampleRate / 1000).toFixed(1)} kHz` : ''}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Upload/Decode Errors Alert Panel */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl text-rose-400 text-sm animate-fade-in" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}
    </div>
  );
}
