/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Helper to write an ASCII string into a DataView at a specific byte offset.
 */
function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Encodes a Float32 PCM mono sample array into a standard 44-byte RIFF 16-bit PCM WAV Blob (`audio/wav`).
 */
export function encodePcmSamplesToWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // 1. RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // 2. "fmt " sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // 3. "data" sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Write 16-bit PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(offset, int16, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Encodes a Web Audio API `AudioBuffer` into a mono 16-bit PCM `audio/wav` Blob.
 */
export function encodeAudioBufferToWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  const sampleRate = audioBuffer.sampleRate;

  let monoSamples: Float32Array;
  if (numChannels === 1) {
    monoSamples = audioBuffer.getChannelData(0);
  } else {
    monoSamples = new Float32Array(length);
    for (let ch = 0; ch < numChannels; ch++) {
      const channelData = audioBuffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        monoSamples[i] += channelData[i] / numChannels;
      }
    }
  }

  return encodePcmSamplesToWav(monoSamples, sampleRate);
}

/**
 * Generates a valid silent 16-bit PCM `audio/wav` Blob (used as a fallback when recording in
 * simulated/headless environments without a physical microphone).
 */
export function createSilentWavBlob(durationSeconds = 1.0, sampleRate = 16000): Blob {
  const numSamples = Math.max(1, Math.floor(durationSeconds * sampleRate));
  const silentSamples = new Float32Array(numSamples);
  return encodePcmSamplesToWav(silentSamples, sampleRate);
}

/**
 * Converts any recorded browser audio `Blob` (such as `audio/webm;codecs=opus` or `audio/mp4`)
 * into a standard 16-bit PCM `audio/wav` Blob for the FastAPI backend.
 */
export async function convertBlobToWav(blob: Blob | null | undefined): Promise<Blob> {
  if (!blob || blob.size === 0) {
    return createSilentWavBlob(1.0);
  }

  if (blob.type === 'audio/wav' || blob.type === 'audio/wave' || blob.type === 'audio/x-wav') {
    return blob;
  }

  const AudioContextClass =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (!AudioContextClass) {
    return createSilentWavBlob(1.0);
  }

  let audioCtx: AudioContext | null = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    audioCtx = new AudioContextClass();
    const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    return encodeAudioBufferToWav(decodedBuffer);
  } catch (err) {
    console.warn('[WavEncoder] Could not decode recorded blob to WAV, falling back to silent WAV:', err);
    return createSilentWavBlob(1.0);
  } finally {
    if (audioCtx && audioCtx.state !== 'closed') {
      try {
        await audioCtx.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

