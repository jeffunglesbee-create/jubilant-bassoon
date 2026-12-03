# Session 2026-12-02 (ET): the THREAD box was the drawer that never closed

**Task:** the owner's "build THREAD", the open item from the `2adc6af` and `b072af9` handoffs: "Live NBA card duplication & inline THREAD box: live cards still render score/period in 3-4 places plus an inline `say something` / `Send` thread input; moving THREAD into the detail drawer and consolidating to one score/clock block was prototyped in `field_simplified_prototype.html`, not yet in `field.js`."

## Premises, each tried with one command (Rule 100)
| premise | command | result |
|---|---|---|
| the prototype exists to build from | `find` over every clone, `git log --all -- field_simplified_prototype.html` in all four repositories, a grep for the name | **refuted: it is nowhere**: not on disk, not in any repository's history, not referenced by any document. The target design lives in a file this session cannot see. |
| the inline THREAD box is the card's own thread drawer | read the card template in `field.js` | the PRIME-circadian card renders a `Thread` button and a `.thread-drawer` with `hidden`, `data-open="0"`, a `.thread-notes` list and the `say something` input with `Send`; `toggleThreadDrawer` flips `hidden` and `data-open` and, on first open, wires the game socket |
| the drawer is actually closed until tapped | the real `.thread-drawer` rule from `index.html` in Chromium on an element with the `hidden` attribute | **refuted: it is open on every PRIME card.** `.thread-drawer{...display:flex...}` is author CSS and beats the browser's `[hidden]{display:none}`; no `[hidden]` override existed for it (the other classes that need one have one). Computed `display: flex`, 41 px tall, with `hidden` set. With `.thread-drawer[hidden]{display:none}`: `display: none`, 0 px. |
| the spec wants it closed | `docs/SPEC-game-thread-2026-07-19.md` | "Tapping it opens a bottom drawer or inline expander"; hidden for PREVIEW and FINAL; the drawer closes on the next poll re-render by design |
| the card shows the score and period in 3 to 4 places | read the card template; try to see a live card | **not verified.** The template has the compact score and period in `.card-right` (`buildCardTimeDisplay`), the live badge, the pulse chip and, in the LATE circadian tier, a final-score recap line; the other places the handoff counts could not be found without seeing a live card, and the screenshot artifact's host is blocked from this sandbox. |

## What was built (one commit)
- `index.html` (CSS, edited directly): `.thread-drawer[hidden]{display:none}` beside the drawer's rule. After this the PRIME card shows the `Thread` button and the drawer opens on tap, which is what `toggleThreadDrawer` and the spec already assumed.
- `smoke.js`: `GAME-THREAD-5`, a structural assertion for the override. smoke 1123 -> 1124. Shown red by removing the rule from a temporary copy of `index.html` (1123 passed, 1 failed, on `GAME-THREAD-5`), green on the real file.
- `SW_VERSION` 2026-12-02e -> 2026-12-02f in `index.html`, `src/legacy/field.js` and `sw.js`.
- A side effect worth knowing: until now the socket for a card's thread was wired only on the first tap of `Thread`, so the always-open drawer on a fresh card had no live wiring behind it; after this change a card shows its input only once it is wired.

## NOT built, and why
- **Consolidating the live card's score and clock into one block**, and **moving THREAD into a separate "detail drawer"**: the specified design is the missing prototype, and the "3 to 4 places" are unverified. There is no separate detail drawer in the code to move it into: the card's `tap for intel` opens the intel view, and the thread drawer is itself the drawer the spec describes. Building either from the handoff's one sentence would be guessing at a layout (CLAUDE.md Rule 9 asks for explicit approval of layout changes, and Rule 8 for diagnosis first).
- STAGED, not seen live. Unblocked when a runner loads the live page during a PRIME window and records, for one live card, the drawer's computed `display` and the places the score and period text appear. Verify: `display` is `none` on every `.thread-drawer[hidden]`, and the census lists the places the handoff counted.
- Not changed: the `Send` and note handlers, the PRIME-only gating, the relay contract.
