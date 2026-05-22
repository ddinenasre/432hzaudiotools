/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TuningPresetId = '432hz' | '528hz' | 'custom';

export interface TuningPreset {
  id: TuningPresetId;
  nameEn: string;
  nameAr: string;
  frequency: number;
  descriptionEn: string;
  descriptionAr: string;
}

export type ConversionMethod = 'resample' | 'pitchShift';

export interface ConversionOptions {
  presetId: TuningPresetId;
  customFrequency: number;
  method: ConversionMethod;
  mp3Bitrate: 128 | 192 | 256 | 320;
}

export interface AudioMetadata {
  name: string;
  size: number;
  duration: number; // in seconds
  type: string;
}

export interface AudioFileState {
  originalFile: File | null;
  originalBuffer: AudioBuffer | null;
  convertedBuffer: AudioBuffer | null;
  metadata: AudioMetadata | null;
  isProcessing: boolean;
  progress: number; // 0 to 100
  error: string | null;
}

export type AppLanguage = 'ar' | 'en';
