import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenAIPetProvider, extractOutputText } from '../../src/server/pets/openai-provider';
import { buildSpritePrompt } from '../../src/server/pets/sprite-style';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('OpenAIPetProvider (fixed provider responses)', () => {
  let logs: string[] = [];
  beforeEach(() => {
    logs = [];
    vi.spyOn(console, 'info').mockImplementation((...args: unknown[]) => {
      logs.push(args.join(' '));
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('sends store:false and parses the card JSON', async () => {
    let sent: Record<string, unknown> = {};
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body)) as Record<string, unknown>;
      return jsonResponse({
        output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ name: 'Bo', appearance: { species: 'dog', description: 'tan', features: [] }, habits: ['snack-stop'], conflicts: [] }) }] }],
        usage: { input_tokens: 100, output_tokens: 40 },
      });
    }) as typeof fetch;
    const provider = new OpenAIPetProvider('sk-test-secret', fakeFetch);
    const r = await provider.interpret({ text: 'my secret pet description' });
    expect(r.ok).toBe(true);
    expect(sent.store).toBe(false);
    expect(sent.model).toBe('gpt-6.1-terra');
    // Logs carry usage only: no key, no player text.
    const all = logs.join('\n');
    expect(all).toContain('"inputTokens":100');
    expect(all).not.toContain('sk-test-secret');
    expect(all).not.toContain('my secret pet description');
  });

  it('returns a safe provider error on HTTP failure', async () => {
    const fakeFetch = (async () => jsonResponse({ error: { message: 'details' } }, 500)) as typeof fetch;
    const provider = new OpenAIPetProvider('sk-test', fakeFetch);
    const r = await provider.generateSprite({ species: 'cat', description: 'grey', features: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.category).toBe('provider');
  });

  it('builds a PNG sprite from b64_json', async () => {
    const fakeFetch = (async () => jsonResponse({ data: [{ b64_json: 'iVBORw0KGgo=' }] })) as typeof fetch;
    const provider = new OpenAIPetProvider('sk-test', fakeFetch);
    const r = await provider.generateSprite({ species: 'cat', description: 'grey', features: [] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.origin).toBe('generated');
      expect(r.value.imageDataUrl.startsWith('data:image/png;base64,')).toBe(true);
    }
  });

  it('sends the doodle style prompt with the pet description to the image model', async () => {
    let sent: Record<string, unknown> = {};
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body)) as Record<string, unknown>;
      return jsonResponse({ data: [{ b64_json: 'iVBORw0KGgo=' }] });
    }) as typeof fetch;
    const provider = new OpenAIPetProvider('sk-test', fakeFetch);
    await provider.generateSprite({ species: 'cat', description: 'A chubby blue cat', features: ['three ears'] });
    const prompt = String(sent.prompt);
    expect(sent.model).toBe('gpt-image-2.6-flare');
    expect(sent.background).toBe('transparent');
    expect(prompt).toContain('hand-drawn');
    expect(prompt).toContain('facing RIGHT');
    expect(prompt).toContain('A chubby blue cat');
    expect(prompt).toContain('three ears');
  });

  it('keeps the transparent-background and originality rules in the style guide', () => {
    const prompt = buildSpritePrompt({ species: 'cat', description: 'like a famous cartoon cat', features: [] });
    expect(prompt).toContain('Transparent background');
    expect(prompt).toContain('Always draw an original character');
    expect(prompt).not.toContain('white background');
  });

  it('extracts output_text from either payload shape', () => {
    expect(extractOutputText({ output_text: 'a' })).toBe('a');
    expect(extractOutputText({ output: [{ content: [{ type: 'output_text', text: 'b' }] }] })).toBe('b');
    expect(extractOutputText({})).toBe(null);
  });
});
