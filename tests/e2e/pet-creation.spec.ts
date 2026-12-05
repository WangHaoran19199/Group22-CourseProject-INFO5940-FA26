import { expect, test, type Page } from '@playwright/test';

// Runs against Vite with VITE_PET_API=mock (see playwright.config.ts).
// Flow: start → draw → describe → send → check → ready.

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
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('ready-name')).toContainText('Biscuit is ready to race!');
  await expect(page.getByTestId('sprite-origin')).toContainText('example');
  await expect(page.getByTestId('step-draw')).toHaveAttribute('data-state', 'skipped');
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
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('sprite-origin')).toContainText('generated');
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
