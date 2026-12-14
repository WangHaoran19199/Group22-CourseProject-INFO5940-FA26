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

interface Capture {
  stream: MediaStream;
  recorder: MediaRecorder;
  chunks: Blob[];
  startedAt: number;
  autoStop: ReturnType<typeof setTimeout>;
  stopped: Promise<boolean>;
}

export class VoiceRecorder {
  private starting: AbortController | null = null;
  private capture: Capture | null = null;
  /** Called if the time limit stops recording on its own. */
  onAutoStop: (() => void) | null = null;

  get recording(): boolean {
    return this.capture?.recorder.state === 'recording';
  }

  async startRecording(): Promise<Result<void>> {
    if (this.recording) return ok(undefined);
    if (this.starting) {
      return fail('recordVoice', 'unavailable', 'Close the current microphone prompt, then try again.', 'voice');
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return fail('recordVoice', 'unavailable', 'Recording is not available in this browser. You can still draw or type.', 'voice');
    }
    const attempt = new AbortController();
    this.starting = attempt;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt.signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return fail('recordVoice', 'superseded', 'Recording cancelled.');
      }
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      });
      const stopped = new Promise<boolean>((resolve) => {
        recorder.addEventListener('stop', () => resolve(true), { once: true });
        recorder.addEventListener('error', () => {
          resolve(false);
          if (this.capture?.recorder === recorder) this.onAutoStop?.();
        }, { once: true });
      });
      recorder.start();
      this.capture = {
        stream, recorder, chunks, stopped,
        startedAt: performance.now(),
        autoStop: setTimeout(() => this.onAutoStop?.(), LIMITS.maxAudioMs),
      };
      return ok(undefined);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (attempt.signal.aborted) return fail('recordVoice', 'superseded', 'Recording cancelled.');
      const message = stream ? 'The microphone could not start.' : 'Microphone access was not allowed.';
      return fail('recordVoice', 'unavailable', `${message} You can still draw or type.`, 'voice');
    } finally {
      this.starting = null;
    }
  }

  async stopRecording(): Promise<Result<AudioClip>> {
    const capture = this.capture;
    if (!capture) return fail('recordVoice', 'input', 'Nothing is being recorded.', 'voice');
    const { recorder, chunks, startedAt } = capture;
    try {
      if (recorder.state !== 'inactive') recorder.stop();
      const completed = await capture.stopped;
      if (this.capture !== capture) return fail('recordVoice', 'superseded', 'Recording cancelled.');
      this.releaseCapture();
      if (!completed) return fail('recordVoice', 'unavailable', 'Recording failed. Try again.', 'voice');
      const durationMs = Math.max(1, Math.min(Math.round(performance.now() - startedAt), LIMITS.maxAudioMs));
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size === 0) return fail('recordVoice', 'input', 'The recording is empty. Try again.', 'voice');
      if (blob.size > LIMITS.maxAudioBytes) return fail('recordVoice', 'input', 'The recording is too large.', 'voice');
      return ok({ mimeType: blob.type, base64: await blobToBase64(blob), durationMs });
    } catch {
      return fail('recordVoice', 'unavailable', 'Recording failed. Try again.', 'voice');
    } finally {
      if (this.capture === capture) this.releaseCapture();
    }
  }

  /** Retires pending permission and stops capture without sending the clip. */
  releaseCapture(): void {
    this.starting?.abort();
    const capture = this.capture;
    if (!capture) return;
    this.capture = null;
    clearTimeout(capture.autoStop);
    try {
      if (capture.recorder.state !== 'inactive') capture.recorder.stop();
    } catch {
      // Track shutdown is still required if the recorder has already failed.
    } finally {
      capture.stream.getTracks().forEach((track) => track.stop());
    }
  }
}
