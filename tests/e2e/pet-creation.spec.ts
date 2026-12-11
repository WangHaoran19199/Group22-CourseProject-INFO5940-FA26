import { expect, test, type Page } from '@playwright/test';

// Runs against Vite with VITE_PET_API=mock (see playwright.config.ts).
// Flow: start → draw → describe → send → check → ready.

test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

const drawLine = async (page: Page, y: number) => {
  const box = (await page.getByTestId('drawing-canvas').boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + y);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + y, { steps: 8 });
  await page.mouse.up();
};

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
  await page.getByTestId('submit').click();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('confirmed-screen')).toBeVisible();
  await step('describe').click();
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
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.getByTestId('submit').press('Enter');
  await expect(page.getByTestId('submit')).toBeDisabled();
  await page.evaluate(() => { location.hash = 'start'; });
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
