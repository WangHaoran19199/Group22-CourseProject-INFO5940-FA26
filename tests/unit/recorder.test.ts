import fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VoiceRecorder } from '../../src/browser/pet/recorder';
import { LIMITS, type AudioClip } from '../../src/shared/pet';
import type { Result } from '../../src/shared/result';

const makeStream = () => {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  return { stream, track };
};

const fakeMedia = (getUserMedia: () => Promise<MediaStream>, bytes = new Uint8Array([1, 2, 3])) => {
  const request = vi.fn(getUserMedia);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: request } });
  vi.stubGlobal('MediaRecorder', class extends EventTarget {
    readonly mimeType = 'audio/webm';
    state: RecordingState = 'inactive';

    start(): void {
      this.state = 'recording';
    }

    stop(): void {
      this.state = 'inactive';
      queueMicrotask(() => {
        const data = new Blob([new Uint8Array(bytes)], { type: this.mimeType });
        this.dispatchEvent(Object.assign(new Event('dataavailable'), { data }));
        this.dispatchEvent(new Event('stop'));
      });
    }
  });
  return request;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('VoiceRecorder', () => {
  it('releases tracks from late permission and prevents a second prompt while the first is outstanding', async () => {
    const first = makeStream();
    const second = makeStream();
    let grant!: (stream: MediaStream) => void;
    const pending = new Promise<MediaStream>((resolve) => { grant = resolve; });
    const request = fakeMedia(() => pending);
    const recorder = new VoiceRecorder();
    const abandoned = recorder.startRecording();
    recorder.releaseCapture();
    expect(await recorder.startRecording()).toMatchObject({ ok: false, error: { category: 'unavailable' } });
    expect(request).toHaveBeenCalledTimes(1);

    grant(first.stream);
    expect(await abandoned).toMatchObject({ ok: false, error: { category: 'superseded' } });
    expect(first.track.stop).toHaveBeenCalledOnce();
    expect(recorder.recording).toBe(false);

    request.mockResolvedValueOnce(second.stream);
    expect(await recorder.startRecording()).toEqual({ ok: true, value: undefined });
    expect(recorder.recording).toBe(true);
    recorder.releaseCapture();
    expect(second.track.stop).toHaveBeenCalledOnce();
  });

  it('can retry after permission is rejected', async () => {
    const { stream, track } = makeStream();
    const request = fakeMedia(async () => stream);
    request.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'));
    const recorder = new VoiceRecorder();

    expect(await recorder.startRecording()).toMatchObject({ ok: false, error: { category: 'unavailable' } });
    expect((await recorder.startRecording()).ok).toBe(true);
    recorder.releaseCapture();
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('releases the stream when the recorder cannot start', async () => {
    const { stream, track } = makeStream();
    fakeMedia(async () => stream);
    const workingRecorder = MediaRecorder;
    vi.stubGlobal('MediaRecorder', class extends workingRecorder {
      override start(): void {
        throw new Error('Recorder unavailable');
      }
    });
    const recorder = new VoiceRecorder();
    expect(await recorder.startRecording()).toMatchObject({ ok: false, error: { category: 'unavailable' } });
    expect(track.stop).toHaveBeenCalledOnce();
    expect(recorder.recording).toBe(false);
  });

  it('stops at the time limit and releases the microphone', async () => {
    vi.useFakeTimers();
    const { stream, track } = makeStream();
    fakeMedia(async () => stream);
    const recorder = new VoiceRecorder();
    let stopped: Promise<Result<AudioClip>> | undefined;
    recorder.onAutoStop = () => { stopped = recorder.stopRecording(); };

    expect((await recorder.startRecording()).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(LIMITS.maxAudioMs - 1);
    expect(stopped).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(await stopped).toMatchObject({ ok: true, value: { durationMs: LIMITS.maxAudioMs } });
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('round-trips audio bytes through base64 across the encoder chunk boundary', async () => {
    const bytes = fc.oneof(
      fc.uint8Array({ minLength: 1, maxLength: 256 }),
      fc.uint8Array({ minLength: 32_765, maxLength: 32_771 }),
    );
    await fc.assert(fc.asyncProperty(bytes, async (original) => {
      const { stream, track } = makeStream();
      fakeMedia(async () => stream, original);
      const recorder = new VoiceRecorder();
      expect((await recorder.startRecording()).ok).toBe(true);
      const clip = await recorder.stopRecording();
      if (!clip.ok) throw new Error(clip.error.message);
      expect(Buffer.from(clip.value.base64, 'base64')).toEqual(Buffer.from(original));
      expect(track.stop).toHaveBeenCalledOnce();
    }), { numRuns: 40 });
  });
});
