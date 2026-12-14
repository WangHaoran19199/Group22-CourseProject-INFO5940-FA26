# Technology record for pet creation

**Reconstructed on December 10, 2026** from the [approved environment](../../../../technical-environment.md), [manifest](../../../../package.json), [lockfile](../../../../package-lock.json), and PR #2. This records what shipped in the branch and where confirmation is pending.

| Area | Recorded decision or observed implementation |
| --- | --- |
| Local runtime | The approved environment targets Node.js 24.22.3 and bundled npm. The manifest requires Node.js 24 or later. The reviewer had Node.js 22.21.1 and npm 10.9.4, so review results identify that environment. |
| Browser and server | Use vanilla TypeScript, HTML5 Canvas, Vite, loopback Express, and plain browser controls. Commit the npm lockfile. |
| Tooling found in PR #2 | The manifest uses `tsx` to execute the local TypeScript server directly, including watch mode. The December 10 design review approved retaining it. The original PR's lockfile resolves `tsx` to 4.23.15. |
| Models | Use `gpt-6.1-terra` for pet interpretation, `gpt-image-2.6-flare` for generated sprites, and `gpt-transcribe` for recordings. Local mock paths support routine development without live calls. |
| Tests | Use Vitest, fast-check, and Playwright with local Chrome for the checked-in journeys. Browser-media review used synthetic audio. |

Windows compatibility can be corrected using the existing tools. The proposed amendment adds no dependency.
