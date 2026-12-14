# Pet creation quality requirements

**Reconstructed on December 10, 2026** for US-01 through US-05. Targets follow the [approved requirements](../../../inception/requirements/requirements.md) and the [technical environment](../../../../technical-environment.md).

| Source | Expected outcome | Evidence or pending check |
| --- | --- | --- |
| NFR-03 · Local operation | Browser and loopback Express server run using the approved environment. A teammate can follow the setup and run commands. | Build passed on Node 22. The documented Windows start and Playwright launcher failed. Verify the corrected commands using the approved Node 24 setup where available. |
| NFR-04 · Privacy | The server owns the key. Explain each outgoing transfer before the player triggers it. Release microphone capture and keep player inputs and generated content out of logs. | Current code discloses interpretation and transcription. Image disclosure, delayed capture, and browser logging have confirmed gaps. |
| NFR-04 · Input validation | Validate supported uploads and sizes on the server and restrict model-proposed behavior. | Text and size checks, declared media types, and habit checks exist. Confirming actual media formats and final recording limits remains an open design item. |
| NFR-05 · Models and cost | Use the approved models, mocks in routine tests, and artwork reuse to limit repeated calls. Record live evidence and costs when the team runs them. | The area lead reports live drawing, text, and voice checks. Independent review used mocks. Demo-device checks, actual latency and cost, and team-account access remain unverified. |
| NFR-06 · Tests | Use examples and generated inputs for eligible creation rules. Exercise browser behavior, including failure and delayed responses. | The original suite has 40 unit tests and seven browser journeys. Focused browser probes cover defects absent from the suite. The amendment needs regression checks for the selected fixes. |

Keep the existing budget and target device assumptions. Record measured results when they exist.
