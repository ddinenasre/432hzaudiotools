/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AppLanguage } from '../types';
import { translations } from '../data/translations';
import { Play, Pause, Volume2, RotateCcw, Sparkles } from 'lucide-react';

interface AudioPlayerProps {
  originalBuffer: AudioBuffer;
  convertedBuffer: AudioBuffer;
  tuningFreq: number;
  lang: AppLanguage;
}

export default function AudioPlayer({
  originalBuffer,
  convertedBuffer,
  tuningFreq,
  lang,
}: AudioPlayerProps) {
  const t = translations[lang];

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(1);
  const [activeTrack, setActiveTrack] = useState<'original' | 'converted'>('converted');
  const [volume, setVolume] = useState(0.85);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const requestRef = useRef<number | null>(null);

  // Lazy instantiate AudioContext securely
  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioCtxClass();
    }
    return audioCtxRef.current;
  };

  // Safely stops the playing audio source node
  const stopPlayingNode = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
      } catch (e) {
        // Safe check for already stopped / inactive source nodes
      }
      sourceNodeRef.current = null;
    }
    if (gainNodeRef.current) {
      try {
        gainNodeRef.current.disconnect();
      } catch (e) {
        // Safe check
      }
      gainNodeRef.current = null;
    }
  };

  // Start playing source with the offset
  const startSource = (offset: number) => {
    try {
      const ctx = getAudioContext();
      
      // Stop existing playback streams
      stopPlayingNode();

      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const activeBuffer = activeTrack === 'original' ? originalBuffer : convertedBuffer;
      if (!activeBuffer) return;

      const source = ctx.createBufferSource();
      source.buffer = activeBuffer;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);

      source.connect(gain);
      gain.connect(ctx.destination);

      // Frame-rate safe clipping
      const safeOffset = Math.max(0, Math.min(offset, activeBuffer.duration - 0.05));
      source.start(0, safeOffset);

      // Track synchronization parameters
      startTimeRef.current = ctx.currentTime - safeOffset;
      sourceNodeRef.current = source;
      gainNodeRef.current = gain;

      // Handle natural ending sequence
      source.onended = () => {
        if (sourceNodeRef.current === source) {
          setIsPlaying(false);
          setCurrentTime(0);
          stopPlayingNode();
        }
      };
    } catch (err) {
      console.error("Web Audio Playback core error:", err);
    }
  };

  // Handles updating playback clock beautifully
  const updateLoop = () => {
    if (!audioCtxRef.current || !isPlaying) return;
    const ctx = audioCtxRef.current;
    const elapsed = ctx.currentTime - startTimeRef.current;
    
    if (elapsed >= duration) {
      setIsPlaying(false);
      setCurrentTime(0);
    } else {
      setCurrentTime(elapsed);
      requestRef.current = requestAnimationFrame(updateLoop);
    }
  };

  // Controls periodic timer while playing
  useEffect(() => {
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(updateLoop);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, duration]);

  // Handle hot-swap switching or active track alteration in-place
  useEffect(() => {
    if (isPlaying) {
      startSource(currentTime);
    }
  }, [activeTrack]);

  // Track initialization / uploads
  useEffect(() => {
    stopPlayingNode();
    setIsPlaying(false);
    setCurrentTime(0);
    if (originalBuffer) {
      setDuration(originalBuffer.duration);
    }
  }, [originalBuffer, convertedBuffer]);

  // Clean-up on component destruction
  useEffect(() => {
    return () => {
      stopPlayingNode();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(e => console.log(e));
        audioCtxRef.current = null;
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  // Pre-calculate RMS waveform peaks for visualization
  const waveformPeaks = useMemo(() => {
    if (!originalBuffer) return [];
    
    const channelData = originalBuffer.getChannelData(0);
    const numBars = 100; // Number of bars to display
    const blockSize = Math.floor(channelData.length / numBars);
    const peaks: number[] = [];
    
    for (let i = 0; i < numBars; i++) {
      let sum = 0;
      const start = i * blockSize;
      const end = Math.min(start + blockSize, channelData.length);
      
      for (let j = start; j < end; j++) {
        sum += channelData[j] * channelData[j];
      }
      
      const rms = Math.sqrt(sum / (end - start || 1));
      peaks.push(rms);
    }
    
    const maxVal = Math.max(...peaks) || 1;
    return peaks.map(p => Math.max(0.12, p / maxVal)); // min height threshold
  }, [originalBuffer]);

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayingNode();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      startSource(currentTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(newVolume, audioCtxRef.current.currentTime);
    }
  };

  const handleSeek = (percentage: number) => {
    const seekTime = percentage * duration;
    setCurrentTime(seekTime);
    if (isPlaying) {
      startSource(seekTime);
    }
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    handleSeek(percentage);
  };

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "00:00";
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleReset = () => {
    setCurrentTime(0);
    if (isPlaying) {
      startSource(0);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 relative overflow-hidden">
      {/* Background radial accent */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            {t.playerTitle}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {t.switchExplanation}
          </p>
        </div>

        {/* Real-time switcher pill */}
        <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            id="track_orig_tab"
            onClick={() => setActiveTrack('original')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
              activeTrack === 'original'
                ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.original}
          </button>
          <button
            id="track_conv_tab"
            onClick={() => setActiveTrack('converted')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-400 ${
              activeTrack === 'converted'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.converted.replace('{tuning}', tuningFreq.toString())}
          </button>
        </div>
      </div>

      {/* Elegant SVG Waveform Visualizer */}
      <div className="space-y-2">
        <div
          id="waveform_container"
          onClick={handleWaveformClick}
          className="h-28 flex items-end gap-[3px] bg-slate-950/70 border border-slate-800/40 hover:border-slate-700/60 rounded-xl px-4 py-3 cursor-pointer transition-colors relative"
        >
          {waveformPeaks.map((peakHeight, i) => {
            const barProgress = i / waveformPeaks.length;
            const currentProgress = currentTime / duration;
            const isPlayed = barProgress <= currentProgress;
            
            return (
              <div
                key={i}
                className="flex-1 rounded-t"
                style={{
                  height: `${peakHeight * 100}%`,
                  backgroundColor: isPlayed ? 'var(--color-active)' : 'var(--color-inactive)',
                  transition: 'background-color 0.1s ease',
                  // CSS Variable injection for tailwind performance
                  '--color-active': activeTrack === 'converted' ? '#f59e0b' : '#38bdf8',
                  '--color-inactive': '#334155',
                } as React.CSSProperties}
              />
            );
          })}
        </div>

        {/* Timers & Progress Seekbar Details */}
        <div className="flex justify-between text-xs font-mono text-slate-400 px-1">
          <span>{formatTime(currentTime)}</span>
          <span className="text-amber-500 bg-amber-500/5 px-2 py-0.5 rounded-full border border-amber-500/10 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            {activeTrack === 'converted' 
              ? `${lang === 'ar' ? 'تردد شافٍ لـ' : 'Healing Pitch'} ${tuningFreq}Hz`
              : `${lang === 'ar' ? 'التردد التجاري القياسي' : 'Concert Standard'} 440Hz`
            }
          </span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Control Buttons Tray */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/50 pt-5">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Play / Pause button */}
          <button
            id="player_play_pause"
            onClick={togglePlay}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              activeTrack === 'converted'
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'bg-sky-500 hover:bg-sky-600 text-slate-950 shadow-lg shadow-sky-500/20'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current translate-x-0.5" />
            )}
          </button>

          {/* Reset button */}
          <button
            id="player_restart"
            onClick={handleReset}
            className="w-10 h-10 rounded-full border border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-100 flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Vol Slider */}
        <div className="flex items-center gap-3 w-full sm:w-48 bg-slate-950 rounded-xl px-3 py-2 border border-slate-850">
          <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            id="player_volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={handleVolumeChange}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>
      </div>
    </div>
  );
}
