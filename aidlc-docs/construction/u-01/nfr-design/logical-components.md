# Pet creation component responsibilities

**Reconstructed on December 10, 2026** from the PR #2 implementation and [approved component methods](../../../inception/application-design/component-methods.md).

| Component | Responsibility and boundary |
| --- | --- |
| Browser view and drawing pad | Own the on-screen workflow, in-memory inputs, recording controls, preview, and transfer notices. Export a cropped PNG and send only selected inputs. |
| Voice recorder | Own microphone permission, capture, release, and conversion of the audio to a transport format. |
| Pet service | Own current draft, request revision, card edits, confirmation, and artwork selection. Publish a confirmed card and sprite together. |
| Browser transport and Express routes | Carry the three pet operations between browser and loopback server. Check incoming payloads and normalize model-proposed card data. |
| Provider adapter | Own the server key, provider requests, timeouts, parsing, and usage-only logs. The mock provides fixed responses. |
| Browser entry point | Mount creation and receive the confirmed pet. PR #2 currently logs the card here. The proposed amendment removes that content from the console. |

The amendment can use these boundaries without changing the public pet contract.
