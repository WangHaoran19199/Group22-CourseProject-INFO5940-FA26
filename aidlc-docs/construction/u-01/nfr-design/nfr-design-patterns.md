# Pet creation quality design

**Reconstructed on December 10, 2026** for PR #2. The team approved the amendment design on December 10. The evidence column describes the reviewed commit.

| Concern | Original design evidenced in the code | Approved amendment |
| --- | --- | --- |
| Microphone lifetime | A recorder stops tracks after ordinary stop or disposal. View navigation currently acts only when capture is recording. | Associate each pending permission request with its recording attempt. Leaving Describe invalidates unresolved permission and releases tracks immediately if permission later succeeds. Preserve the ordinary deliberate Stop path. |
| Stale results | The service aborts pending browser requests when it starts another draft and checks the draft revision after asynchronous work. | Lock card editing while artwork generates. Leaving Check cancels that confirmation and releases the editing lock. A late success or error cannot change the draft or any later attempt. |
| Private content | Loopback request validation, server-held key, Responses `store: false`, plain-text card rendering, and provider usage logs protect the normal boundary. | Remove card content from browser logging. Show the image transfer before Confirm when the request will generate artwork. Reuse the same artwork decision used by the service so the disclosure matches the call. |
| Paid operations and local commands | The provider applies timeouts, and the service reuses artwork after habit-only edits. npm and Playwright launch settings use inline environment assignments. | Keep current providers and artwork reuse. Use cross-platform local and test settings with the existing tools. |
| Verification | Mocks exercise routine creation and keep automated calls off the hosted provider. | Verify delayed permission, confirmation during generation, example source, disclosure, and Windows commands. Keep demo-device and live evidence distinct. |

## Configured extensions

- Resiliency Baseline and Security Baseline are disabled. The team's NFR-04 privacy basics continue to apply.
- PBT-02 needs a round-trip check where an application-owned conversion has a logical inverse. The recorder's binary-to-base64 conversion is a candidate. Cropped raster export is lossy. A round-trip check for that export is inapplicable.
- PBT-03 has direct evidence for the supported-habit invariant and for stable appearance matching. Additional pure invariants in changed code need corresponding coverage where applicable.
- PBT-07 is evidenced for those checks by mixed catalog and arbitrary habit IDs and bounded feature lists. Review generators for any newly selected transformation.
- PBT-08 uses fast-check's normal shrinking and failure reporting in the current tests. The reviewed revision supplies no CI evidence for those tests.
- PBT-09 is evidenced by fast-check configured with Vitest.

[Extension decisions](../../../aidlc-state.md#extension-configuration) · [Unit test evidence](../../../../tests/unit/pet-validation.test.ts)
