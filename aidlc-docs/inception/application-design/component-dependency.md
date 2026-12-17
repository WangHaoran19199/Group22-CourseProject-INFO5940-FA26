# Component dependencies and data flow

**Application Design · approved by Group 22 on November 24, 2026.** Read the matrix by row. A cell identifies a direct call made by that row’s component. Returned data and completion notifications travel back through the same interface and do not introduce another component dependency.

| Caller / callee | UI | Session | Pet | Engine | Commentary | Speech | API |
|---|---|---|---|---|---|---|---|
| UI | — | S | — | — | — | — | — |
| Session | — | — | S/A | S | S/A | — | — |
| Pet | — | — | — | — | — | — | A |
| Engine | — | — | — | — | — | — | — |
| Commentary | — | — | — | — | — | S | A |
| Speech | — | — | — | — | — | — | — |
| API | — | — | — | — | — | — | — |

**S** is a direct synchronous call. **A** is an asynchronous request. **S/A** covers both. Speech dispatch returns immediately and reports playback completion later. UI subscribes to Session for view changes. Session subscribes to Commentary for captions, sound status, and asynchronous errors. These are callbacks registered on the named interfaces.

## Creation and confirmation

```mermaid
flowchart TD
    Source["Sketch, text, or edited transcript"]
    Example["Bundled source and editable card"]
    Interpret["Local API interpretation"]
    Review["Shared card review"]
    Card["Player confirmed card"]
    Drawing["Original drawing or matching sprite"]
    Generate["Local API sprite generation"]
    Ready["Session holds confirmed pet and sprite"]
    Source -->|fresh input| Interpret
    Interpret -->|draft and conflicts| Review
    Example -->|copy| Review
    Review -->|edit and clarify| Review
    Review -->|confirm| Card
    Card -->|art available| Drawing
    Card -->|needs new artwork| Generate
    Drawing -->|sprite| Ready
    Generate -->|sprite| Ready
```

Fresh creation and the bundled example meet at the same editable card. A voice recording passes through API for transcription before it becomes reviewed input. Card edits and clarification answers stay in the draft. Confirmation produces a matching card and sprite. For a pet without a drawing, an existing generated sprite is reusable only for the same appearance. Session checks the request still belongs to the current draft before accepting the pair.

## Racing and narration

```mermaid
flowchart TD
    Engine["Engine"]
    Session["Session"]
    UI["Canvas and results"]
    Commentary["Commentary"]
    API["Local AI API"]
    Speech["Browser speech"]
    Engine -->|snapshot and ordered events| Session
    Session -->|snapshot and new events| UI
    Session -->|same race update| Commentary
    Commentary -->|cues and lane facts| API
    API -->|validated phrase and moment choices| Commentary
    Commentary -->|eligible current line| Speech
    Speech -->|utterance ended| Commentary
    Commentary -->|captions and status| Session
```

The second diagram follows data. Engine returns ordered updates to Session, which shares them with the renderer and Commentary. Commentary keeps the source event in the browser and sends only cue identifiers and lane facts to the API. The browser checks that the lead still holds before displaying or speaking a highlight. Session publishes the official ranking immediately and supplies the final record to Commentary locally for recap selection.

## Integration boundaries

| Boundary | Payload and direction | How to examine it later |
|---|---|---|
| UI and devices | Pointer strokes and an explicitly requested microphone clip enter UI. UI renders positions and text, and releases microphone tracks. | Use Playwright fixtures for independent and combined inputs. Verify actual microphone capture on the demo laptop separately. |
| Session and Engine | Session supplies game time and timed inputs. Engine returns a snapshot, newly ordered events, and eventually the official result. | Drive the engine without Canvas or a network connection. For the same inputs, course and seed, compare event order and final ranking. |
| Pet or Commentary and API | Only the local server calls the hosted provider. Send the selected creation input or the relevant race facts, then return a validated result or named failure. | Substitute mock responses for all six [API operations](component-methods.md#api). Hold a response across correction, finish, replay, or restart. |
| Commentary and Speech | Commentary supplies a freshness check. Speech manages one job and one waiting highlight. | Use a fake voice to complete a line after mute or reset. Check that interrupting a recap also cancels its remaining sentences. |

[Component responsibilities](components.md) · [Services](services.md) · [Design overview](application-design.md)
