# Build Draw & Dash locally

U-01 uses one npm project. The browser bundle and the loopback Express API run on the same laptop. Start at the repository root in a fresh PowerShell window. Use Node.js 24 LTS (tested with 24.22.3), npm and desktop Chrome. The [technical environment](../../../technical-environment.md) defines the stack. No database or hosted deployment is required.

## Install and build

```powershell
node --version
npm --version
npm ci
npm run typecheck
npm run build
```

Check the exit status after each command. Use a clean checkout for `npm ci`, which replaces installed packages using [package-lock.json](../../../package-lock.json). It needs registry access or a populated npm cache. Express runs the server. TypeScript, Vite, tsx, Vitest, fast-check and Playwright are installed locally. No credentials are required for these steps.

The build runs TypeScript without emitting JavaScript, then Vite. Expect `dist/index.html` and hashed JavaScript and CSS under `dist/assets/`. Check the current build output before starting the server. Old files can remain after a failed check.

## Run the built game

```powershell
$env:PET_PROVIDER = 'mock'
$env:API_PORT = '8787'
npm start
```

Verify the startup log identifies the mock provider. Open [Draw & Dash](http://127.0.0.1:8787/) in Chrome. This path uses the built client, local HTTP routes and browser voice. The separate `npm run dev:mock` path simulates speech and bypasses Express. Stop the server with Ctrl+C and close the shell when finished.

## Troubleshooting

- If the terminal selects Node 22, switch to Node 24 and recheck the version before installing. Resolve lockfile mismatches against the reviewed revision instead of silently upgrading dependencies.
- For a compiler failure, rerun `npm run typecheck` and isolate the first diagnostic. A successful type check alone does not prove the bundle builds.
- If the port is occupied, stop only your own previous server or choose another free loopback port and update the URL. Playwright needs its own port 5174.
- A process launch error such as `spawn EPERM` can prevent tsx, test workers or Chrome from starting. Report the blocked step. Use the [threaded Vitest run](unit-test-instructions.md) where applicable and check the PR jobs separately.
