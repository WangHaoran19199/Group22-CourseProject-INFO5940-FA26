import { expect, test, type Page } from '@playwright/test';

// Runs against Vite with VITE_PET_API=mock (see playwright.config.ts).
// Flow: start → draw → describe → send → check → ready.

test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

const drawLine = async (page: Page, y: number) => {
  const canvas = page.getByTestId('drawing-canvas');
  await expect(canvas).toBeVisible();
  // Finish the screen entrance before converting CSS coordinates into ink pixels.
  await canvas.evaluate(node => Promise.all(node.closest('.screen')!.getAnimations().map(a => a.finished)).then(() => {}));
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + y);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + y, { steps: 8 });
  await page.mouse.up();
};

async function failNextPetRequest(
  page: Page,
  operation: 'interpret' | 'generateSprite',
  category: 'provider' | 'network',
) {
  await page.evaluate(async ({ operation, category }) => {
    // Use the actual Vite module URL, including its cache key, to patch the running mock.
    const modulePath = performance.getEntriesByType('resource')
      .find(entry => new URL(entry.name).pathname === '/client/pet-api.ts')?.name;
    if (!modulePath) throw new Error('Pet mock module was not loaded');
    const { MockPetApi } = await import(modulePath) as typeof import('../../src/browser/client/pet-api');
    const original = MockPetApi.prototype[operation];
    let failed = false;
    Object.defineProperty(MockPetApi.prototype, operation, {
      value: new Proxy(original, {
        apply(target, receiver, args) {
          if (failed) return Reflect.apply(target, receiver, args);
          failed = true;
          return Promise.resolve({ ok: false, error: { operation, category, message: 'Something went wrong.' } });
        },
      }),
    });
  }, { operation, category });
}

test('start screen explains the game and that drawing is optional', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('how-to-play')).toContainText('Race');
  await page.getByTestId('start-create').click();
  await expect(page.getByTestId('optional-draw')).toBeVisible();
  await expect(page.getByTestId('next-draw')).toContainText('Skip drawing');
  await drawLine(page, 120);
  await expect(page.getByTestId('next-draw')).toContainText('Next');
});

test('progress steps are clickable, and lock when inputs change', async ({ page }) => {
  const step = (id: string) => page.getByTestId(`step-${id}`).locator('button');
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await expect(step('send')).toBeDisabled();
  await step('describe').click();
  await page.getByTestId('text-input').fill('A green dog with four legs');
  await step('send').click();
  await expect(page.getByTestId('submit')).toBeVisible();
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('review-screen')).toBeVisible();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('confirmed-screen')).toBeVisible();
  await step('describe').click();
  await expect(page.getByTestId('text-input')).toBeVisible();
  await step('ready').click();
  await expect(page.getByTestId('ready-name')).toBeVisible();
  await step('describe').click();
  await page.getByTestId('text-input').fill('A purple cat with legs');
  await expect(step('check')).toBeDisabled();
  await expect(step('ready')).toBeDisabled();
});

test('quick play with a prepared example', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('example-example-dog').click();
  await expect(page.getByTestId('review-screen')).toBeVisible();
  await expect(page.getByTestId('name')).toHaveValue('Biscuit');
  await expect(page.getByTestId('artwork-disclosure')).toBeHidden();
  await page.getByTestId('step-describe').getByRole('button').click();
  await expect(page.getByTestId('text-input')).toHaveValue(/roly-poly tan puppy/);
  await page.getByTestId('next-describe').click();
  await expect(page.getByTestId('disclosure')).toContainText('bundled card and artwork');
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('name')).toHaveValue('Biscuit');
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('ready-name')).toContainText('Biscuit is ready to race!');
  await expect(page.getByTestId('sprite-origin')).toContainText('example');
  await expect(page.getByTestId('step-draw')).toHaveAttribute('data-state', 'skipped');
  await expect(page.getByTestId('edit-again')).toBeEnabled();
  await expect(page.getByTestId('start-over')).toBeEnabled();
  await page.getByTestId('start-race').click();
  await expect(page.getByTestId('race')).toBeVisible();
  await expect(page.getByTestId('confirmed-screen')).toBeHidden();
  await page.getByTestId('race-back').click();
  await expect(page.getByTestId('start-race')).toBeEnabled();
  await expect(page.getByTestId('ready-name')).toContainText('Biscuit');
});

test('editing a prepared example source requires fresh interpretation', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('An earlier description');
  await page.goBack();
  await page.goBack();

  await page.getByTestId('example-example-dog').click();
  await page.getByTestId('step-describe').getByRole('button').click();
  await expect(page.getByTestId('text-input')).toHaveValue(/roly-poly tan puppy/);
  await page.getByTestId('text-input').fill('A purple cat that likes naps');
  await expect(page.getByTestId('step-check').getByRole('button')).toBeDisabled();
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('appearance')).toHaveValue('A purple cat that likes naps');
  await expect(page.getByTestId('artwork-disclosure')).toContainText('artwork locally');
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toContainText('generated');
});

test('a prepared example can open while an earlier interpretation is pending', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('An earlier purple cat');
  await page.getByTestId('next-describe').click();
  await expect(page.getByTestId('submit')).toBeVisible();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.getByTestId('submit').press('Enter');
  await expect(page.getByTestId('submit')).toBeDisabled();
  await page.evaluate(() => { location.hash = 'start'; });
  await expect(page.getByTestId('example-example-dog')).toBeVisible();
  await page.getByTestId('example-example-dog').press('Enter');
  await expect(page.getByTestId('name')).toHaveValue('Biscuit');
  await page.clock.runFor(400);
  await expect(page.getByTestId('name')).toHaveValue('Biscuit');
  await page.getByTestId('confirm').press('Enter');
  await expect(page.getByTestId('sprite-origin')).toContainText('example');
});

test('text alone: describe, send, check, ready', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await expect(page.getByTestId('next-describe')).toBeDisabled();
  await page.getByTestId('text-input').fill('A blue pet with three ears that likes naps');
  await page.getByTestId('next-describe').click();
  await expect(page.getByTestId('disclosure')).toContainText('your description');
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('habit-nap-slowdown')).toBeChecked();
  await expect(page.getByTestId('artwork-disclosure')).toBeVisible();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toContainText('generated');
});

test('failed interpretation keeps the description and points to Create pet', async ({ page }) => {
  await page.goto('/');
  await failNextPetRequest(page, 'interpret', 'provider');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  const description = 'A green dog with four legs';
  const input = page.getByTestId('text-input');
  await input.fill(description);
  await page.getByTestId('next-describe').click();

  const create = page.getByRole('button', { name: 'Create pet', exact: true });
  const error = page.getByRole('alert');
  await create.click();
  await expect(error).toHaveText('We couldn’t interpret your pet. Select Create pet to try again.');
  await expect(create).toBeEnabled();

  await page.getByTestId('step-describe').getByRole('button').click();
  await expect(input).toHaveValue(description);
  await page.getByTestId('next-describe').click();
  await create.click();
  await expect(page.getByTestId('appearance')).toHaveValue(description);
  await page.getByTestId('step-send').getByRole('button').click();
  await expect(error).toBeEmpty();
});

test('failed image generation keeps the edited card and points to Confirm pet', async ({ page }) => {
  await page.goto('/');
  await failNextPetRequest(page, 'generateSprite', 'network');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('A blue cat with four legs');
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();

  const name = page.getByTestId('name');
  const confirm = page.getByRole('button', { name: 'Confirm pet', exact: true });
  const error = page.getByTestId('review-screen').locator('[role="alert"]');
  await name.fill('Bluebell');
  await confirm.click();
  await expect(error).toHaveText('We couldn’t create your pet’s image. Select Confirm pet to try again.');
  await expect(confirm).toBeEnabled();
  await expect(name).toBeEnabled();
  await expect(name).toHaveValue('Bluebell');

  await confirm.click();
  await expect(page.getByTestId('ready-name')).toContainText('Bluebell');
  await expect(page.getByTestId('sprite-origin')).toHaveText('Artwork: generated');
  await expect(error).toBeEmpty();
});

test('leaving confirmation unlocks editing and prevents an old result from opening Ready', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('A blue cat');
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('review-screen')).toBeVisible();

  const confirm = page.getByTestId('confirm');
  const name = page.getByTestId('name');
  const describe = page.getByTestId('step-describe').getByRole('button');

  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await confirm.press('Enter');
  await expect(name).toBeDisabled();
  await expect(page.getByTestId('habit-nap-slowdown')).toBeDisabled();
  await expect(confirm).toBeDisabled();
  await expect(describe).toBeEnabled();

  await describe.press('Enter');
  await expect(page.getByTestId('text-input')).toBeVisible();
  await page.clock.runFor(400);
  await expect(page.getByTestId('confirmed-screen')).toBeHidden();
  await page.clock.resume();

  await page.getByTestId('step-check').getByRole('button').click();
  await expect(name).toBeEnabled();
  await expect(page.getByTestId('review-screen').getByRole('alert')).toBeEmpty();
  await name.fill('Bluebell');
  await confirm.click();
  await expect(page.getByTestId('ready-name')).toContainText('Bluebell');
});

test('a microphone track granted after leaving Describe is released', async ({ page }) => {
  await page.addInitScript(() => {
    const request = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      await new Promise<void>((resolve) => {
        window.addEventListener('grant-test-microphone', () => resolve(), { once: true });
        document.documentElement.dataset.testMic = 'pending';
      });
      const stream = await request(constraints);
      const track = stream.getAudioTracks()[0]!;
      const stop = track.stop.bind(track);
      track.stop = () => {
        stop();
        document.documentElement.dataset.testMic = track.readyState;
      };
      document.documentElement.dataset.testMic = track.readyState;
      return stream;
    };
  });
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('record').click();
  const documentElement = page.locator('html');
  await expect(documentElement).toHaveAttribute('data-test-mic', 'pending');
  await expect(page.getByTestId('record')).toBeDisabled();
  await page.getByTestId('step-draw').getByRole('button').click();
  await expect(page.getByTestId('drawing-canvas')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('grant-test-microphone')));
  await expect(documentElement).toHaveAttribute('data-test-mic', 'ended');
  await page.getByTestId('next-draw').click();
  await expect(page.getByTestId('record')).toHaveText('Record');
  await expect(page.getByTestId('record')).toBeEnabled();
});

test('deliberate Stop produces an editable transcript for a voice-only pet', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  const record = page.getByTestId('record');
  await record.click();
  await expect(record).toHaveText('Stop');
  // Give the synthetic device time to supply an audio chunk before stopping.
  await page.waitForTimeout(250);
  await record.click();
  const transcript = page.getByTestId('transcript');
  await expect(transcript).toHaveValue(/likes naps/);
  await transcript.fill('A dog that likes snacks');
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('habit-snack-stop')).toBeChecked();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toContainText('generated');
});

test('confirming a pet does not log its personal card details', async ({ page }) => {
  const consoleMessages: string[] = [];
  page.on('console', (message) => consoleMessages.push(message.text()));
  await page.goto('/');
  await page.getByTestId('example-example-dog').click();
  const privateName = 'Test pet private name';
  await page.getByTestId('name').fill(privateName);
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('ready-name')).toContainText(privateName);
  expect(consoleMessages.join('\n')).not.toContain(privateName);
});

test('back keeps inputs; browser back works too', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await drawLine(page, 100);
  await drawLine(page, 220);
  await expect(page.getByTestId('stroke-count')).toContainText('2 strokes');
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('A dog');
  await page.goBack();
  await expect(page.getByTestId('stroke-count')).toContainText('2 strokes');
  await page.goForward();
  await expect(page.getByTestId('text-input')).toHaveValue('A dog');
});

test('stroke eraser and clear canvas; drawing becomes the sprite', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await drawLine(page, 100);
  await drawLine(page, 220);
  await page.getByTestId('eraser').click();
  const box = (await page.getByTestId('drawing-canvas').boundingBox())!;
  await page.mouse.click(box.x + 150, box.y + 100);
  await expect(page.getByTestId('stroke-count')).toContainText('1 stroke');
  await page.getByTestId('clear').click();
  await expect(page.getByTestId('stroke-count')).toContainText('Empty');
  await page.getByTestId('brush-crayon').click();
  await page.getByTestId('color-red').click();
  await drawLine(page, 150);
  await page.getByTestId('next-draw').click();
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  // A drawing without legs: the game asks how the pet moves (guidance, not a block on drawing).
  await page.getByTestId('conflict-movement').getByLabel('It hops').check();
  await expect(page.getByTestId('artwork-disclosure')).toBeHidden();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toContainText('drawing');
  await expect(page.getByTestId('motion')).toContainText('It hops');
});

test('Undo keeps the earlier stroke in the canvas and confirmed artwork', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  await expect(undo).toBeDisabled();
  await drawLine(page, 100);
  await page.getByTestId('color-red').click();
  await drawLine(page, 220);
  await expect(page.getByTestId('stroke-count')).toHaveText('2 strokes');

  await undo.click();
  await expect(page.getByTestId('stroke-count')).toHaveText('1 stroke');
  const pixels = await page.getByTestId('drawing-canvas').evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const box = canvas.getBoundingClientRect();
    const context = canvas.getContext('2d')!;
    const x = Math.round(150 * canvas.width / box.width);
    return [100, 220].map((y) => {
      const canvasY = Math.round(y * canvas.height / box.height);
      return [...context.getImageData(x, canvasY, 1, 1).data];
    });
  });
  expect(pixels).toEqual([[26, 26, 46, 255], [255, 255, 255, 255]]);

  await page.getByTestId('next-draw').click();
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  await page.getByTestId('conflict-movement').getByLabel('It hops').check();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toHaveText('Artwork: drawing');
  const artwork = await page.getByTestId('confirmed-sprite').evaluate(async (node) => {
    const img = node as HTMLImageElement;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const context = canvas.getContext('2d')!;
    context.drawImage(img, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let ink = 0;
    let red = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255) continue;
      if (data[i] === 26 && data[i + 1] === 26 && data[i + 2] === 46) ink++;
      if (data[i] === 230 && data[i + 1] === 57 && data[i + 2] === 70) red++;
    }
    return { ink, red };
  });
  expect(artwork.ink).toBeGreaterThan(0);
  expect(artwork.red).toBe(0);

  await page.getByTestId('step-draw').getByRole('button').click();
  await undo.click();
  await expect(undo).toBeDisabled();
  await expect(page.getByTestId('next-draw')).toHaveText('Skip drawing');
  await expect(page.getByTestId('step-ready').getByRole('button')).toBeDisabled();
});

test('wings that cannot fly need an answer before confirming', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-create').click();
  await page.getByTestId('next-draw').click();
  await page.getByTestId('text-input').fill('A dog with wings that cannot fly');
  await page.getByTestId('next-describe').click();
  await page.getByTestId('submit').click();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('review-screen').getByRole('alert')).toContainText('Answer the question');
  await page.getByTestId('conflict-wings').getByLabel('Decorative only').check();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('confirmed-screen')).toBeVisible();
});
