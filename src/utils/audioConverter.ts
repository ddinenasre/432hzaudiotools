/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import lamejs from 'lamejs';
import { ConversionMethod } from '../types';

/**
 * Decodes an uploaded Audio File to an AudioBuffer.
 */
export async function decodeAudio(file: File, audioCtx: AudioContext): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  return await audioCtx.decodeAudioData(arrayBuffer);
}

/**
 * Changes pitch from baseFreq (default 440Hz) to targetFreq (default 432Hz)
 * by resampling. This affects speed relative to the ratio, providing an
 * analog-style high-fidelity (zero-artifact) pitch and tempo shift.
 */
export async function changePitchByResampling(
  originalBuffer: AudioBuffer,
  targetFreq: number,
  sourceFreq: number = 440
): Promise<AudioBuffer> {
  const ratio = targetFreq / sourceFreq;
  const numOfChannels = originalBuffer.numberOfChannels;
  const originalSampleRate = originalBuffer.sampleRate;
  
  // Audio length is scaled relative to the speed shift
  const targetLength = Math.ceil(originalBuffer.length / ratio);
  
  // Use OfflineAudioContext for rendering
  const offlineCtx = new OfflineAudioContext(
    numOfChannels,
    targetLength,
    originalSampleRate
  );
  
  const bufferSource = offlineCtx.createBufferSource();
  bufferSource.buffer = originalBuffer;
  bufferSource.playbackRate.value = ratio;
  bufferSource.connect(offlineCtx.destination);
  bufferSource.start(0);
  
  return await offlineCtx.startRendering();
}

/**
 * Changes pitch from baseFreq to targetFreq while attempting to preserve tempo
 * using a granular Overlap-Add (OLA) pitch shifter.
 */
export function changePitchWithConstantTempo(
  originalBuffer: AudioBuffer,
  targetFreq: number,
  sourceFreq: number = 440,
  onProgress?: (progress: number) => void
): AudioBuffer {
  const ratio = targetFreq / sourceFreq;
  
  if (Math.abs(ratio - 1) < 0.0001) {
    return originalBuffer;
  }
  
  const numChannels = originalBuffer.numberOfChannels;
  const sampleRate = originalBuffer.sampleRate;
  const length = originalBuffer.length;
  
  // Create output buffer with the same length
  // We can use standard AudioContext to provision an empty buffer
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const outputBuffer = audioCtx.createBuffer(numChannels, length, sampleRate);
  
  // Settings for Granular OLA Shifter
  const windowSize = 2560; // large enough for base notes, small enough to restrict echo
  const overlap = 4;
  const hopSize = windowSize / overlap;
  
  // Hanning Window
  const fftWindow = new Float32Array(windowSize);
  for (let i = 0; i < windowSize; i++) {
    fftWindow[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (windowSize - 1)));
  }
  
  for (let ch = 0; ch < numChannels; ch++) {
    const input = originalBuffer.getChannelData(ch);
    const output = outputBuffer.getChannelData(ch);
    
    // Accumulator and Weight arrays to merge overlapping windows
    const accum = new Float32Array(length + windowSize);
    const weights = new Float32Array(length + windowSize);
    
    let outPos = 0;
    let inPos = 0;
    
    while (outPos < length && inPos < length) {
      for (let i = 0; i < windowSize; i++) {
        const sampleOffset = (i - windowSize / 2) * ratio;
        const readIdx = inPos + windowSize / 2 + sampleOffset;
        
        // Linear interpolation
        const baseIdx = Math.floor(readIdx);
        const frac = readIdx - baseIdx;
        let pcm = 0;
        
        if (baseIdx >= 0 && baseIdx < length - 1) {
          pcm = (1 - frac) * input[baseIdx] + frac * input[baseIdx + 1];
        } else if (baseIdx >= 0 && baseIdx < length) {
          pcm = input[baseIdx];
        }
        
        const writeIdx = outPos + i;
        if (writeIdx < accum.length) {
          const w = fftWindow[i];
          accum[writeIdx] += pcm * w;
          weights[writeIdx] += w;
        }
      }
      
      outPos += hopSize;
      inPos += hopSize / ratio;
      
      // Callback progress updates (track channel 0)
      if (ch === 0 && onProgress && outPos % (hopSize * 64) === 0) {
        onProgress(Math.min(95, Math.round((outPos / length) * 100)));
      }
    }
    
    // Normalized overlap output
    for (let i = 0; i < length; i++) {
      if (weights[i] > 1e-4) {
        output[i] = accum[i] / weights[i];
      } else {
        output[i] = accum[i];
      }
    }
  }
  
  if (onProgress) {
    onProgress(100);
  }
  
  return outputBuffer;
}

/**
 * Converts an AudioBuffer to an 16bit stereo/mono WAV format in an ArrayBuffer.
 */
export function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numOfChan = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  
  let result;
  if (numOfChan === 2) {
    result = interleave(buffer.getChannelData(0), buffer.getChannelData(1));
  } else {
    result = buffer.getChannelData(0);
  }
  
  const bufferLength = result.length * 2;
  const arrayBuffer = new ArrayBuffer(44 + bufferLength);
  const view = new DataView(arrayBuffer);
  
  // Header chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + bufferLength, true);
  writeString(view, 8, 'WAVE');
  
  // Sub-chunk 1: Format details
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
  view.setUint16(32, numOfChan * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  
  // Sub-chunk 2: Playable Audio Samples
  writeString(view, 36, 'data');
  view.setUint32(40, bufferLength, true);
  
  floatTo16BitPCM(view, 44, result);
  
  return arrayBuffer;
}

function interleave(inputL: Float32Array, inputR: Float32Array): Float32Array {
  const length = inputL.length + inputR.length;
  const result = new Float32Array(length);
  let index = 0;
  let inputIndex = 0;
  
  while (index < length) {
    result[index++] = inputL[inputIndex];
    result[index++] = inputR[inputIndex];
    inputIndex++;
  }
  return result;
}

function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Encodes an AudioBuffer into MP3 using lamejs.
 */
export function audioBufferToMp3(
  audioBuffer: AudioBuffer,
  kbps: number = 192,
  onProgress?: (progress: number) => void
): Blob {
  const channels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  
  // Instantiating the encoder from the imported lamejs library
  // In some JS targets, lamejs.Mp3Encoder is the direct path
  const Mp3EncoderClass = (lamejs as any).Mp3Encoder || (lamejs as any).default?.Mp3Encoder;
  if (!Mp3EncoderClass) {
    throw new Error('Could not resolve lamejs Mp3Encoder class.');
  }

  const mp3encoder = new Mp3EncoderClass(channels, sampleRate, kbps);
  const mp3Data: any[] = [];
  const sampleBlockSize = 1152 * 4; // standard block size for encoding chunk chunks
  
  if (channels === 2) {
    const leftFloat = audioBuffer.getChannelData(0);
    const rightFloat = audioBuffer.getChannelData(1);
    const length = leftFloat.length;
    
    // Convert float to 16-bit integers
    const leftInt16 = new Int16Array(length);
    const rightInt16 = new Int16Array(length);
    for (let i = 0; i < length; i++) {
      const sL = Math.max(-1, Math.min(1, leftFloat[i]));
      leftInt16[i] = sL < 0 ? sL * 0x8000 : sL * 0x7FFF;
      
      const sR = Math.max(-1, Math.min(1, rightFloat[i]));
      rightInt16[i] = sR < 0 ? sR * 0x8000 : sR * 0x7FFF;
    }
    
    for (let i = 0; i < length; i += sampleBlockSize) {
      const leftChunk = leftInt16.subarray(i, i + sampleBlockSize);
      const rightChunk = rightInt16.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
      
      if (onProgress && i % (sampleBlockSize * 10) === 0) {
        onProgress(Math.min(95, Math.round((i / length) * 100)));
      }
    }
  } else {
    // Mono audio encoding
    const monoFloat = audioBuffer.getChannelData(0);
    const length = monoFloat.length;
    
    const monoInt16 = new Int16Array(length);
    for (let i = 0; i < length; i++) {
      const s = Math.max(-1, Math.min(1, monoFloat[i]));
      monoInt16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    
    for (let i = 0; i < length; i += sampleBlockSize) {
      const chunk = monoInt16.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(chunk);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
      
      if (onProgress && i % (sampleBlockSize * 10) === 0) {
        onProgress(Math.min(95, Math.round((i / length) * 100)));
      }
    }
  }
  
  const d = mp3encoder.flush();
  if (d.length > 0) {
    mp3Data.push(d);
  }
  
  if (onProgress) {
    onProgress(100);
  }
  
  return new Blob(mp3Data, { type: 'audio/mp3' });
}
