// Microphone capture for the voice creation path (UI-owned, US-02).
// Permission is requested only when recording starts; tracks are always
// released when recording ends, is cancelled, or fails.

import { LIMITS, type AudioClip } from '../../shared/pet';
import { fail, ok, type Result } from '../../shared/result';

const blobToBase64 = async (blob: Blob): Promise<string> => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

export class VoiceRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private autoStop: ReturnType<typeof setTimeout> | null = null;
  private stopped: Promise<void> | null = null;
  /** Called if the time limit stops recording on its own. */
  onAutoStop: (() => void) | null = null;

  get recording(): boolean {
    return this.recorder?.state === 'recording';
  }

  async startRecording(): Promise<Result<void>> {
    if (this.recording) return ok(undefined);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return fail('recordVoice', 'unavailable', 'Recording is not available in this browser. You can still draw or type.', 'voice');
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return fail('recordVoice', 'unavailable', 'Microphone access was not allowed. You can still draw or type.', 'voice');
    }
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream);
    this.recorder.addEventListener('dataavailable', (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    });
    this.stopped = new Promise((resolve) => this.recorder!.addEventListener('stop', () => resolve(), { once: true }));
    this.recorder.start();
    this.startedAt = performance.now();
    this.autoStop = setTimeout(() => this.onAutoStop?.(), LIMITS.maxAudioMs);
    return ok(undefined);
  }

  async stopRecording(): Promise<Result<AudioClip>> {
    const recorder = this.recorder;
    if (!recorder) return fail('recordVoice', 'input', 'Nothing is being recorded.', 'voice');
    try {
      if (recorder.state !== 'inactive') recorder.stop();
      await this.stopped;
      const durationMs = Math.min(Math.round(performance.now() - this.startedAt), LIMITS.maxAudioMs);
      const blob = new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size === 0) return fail('recordVoice', 'input', 'The recording is empty. Try again.', 'voice');
      if (blob.size > LIMITS.maxAudioBytes) return fail('recordVoice', 'input', 'The recording is too large.', 'voice');
      return ok({ mimeType: blob.type, base64: await blobToBase64(blob), durationMs });
    } finally {
      this.releaseCapture();
    }
  }

  /** Stops any remaining tracks (restart, exit, disposal). */
  releaseCapture(): void {
    if (this.autoStop) clearTimeout(this.autoStop);
    this.autoStop = null;
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}
