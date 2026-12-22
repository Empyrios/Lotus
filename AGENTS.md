# AGENTS.md — Instructions for AI Coding Agents

Applies to **Gemini Antigravity**, **Claude Code**, **ChatGPT Codex**, and human collaborators working on `Empyrios/Lotus`.

## Environment & Commands

- Primary branch is `main` on `https://github.com/Empyrios/Lotus`. Never force-push or overwrite collaborator history.
- On **Windows PowerShell 5.1**, `npm`/`npx` may fail due to execution policy — always use `npm.cmd` and `npx.cmd`. Use `;` instead of `&&`.
- Always run before committing:
  1. `npx.cmd tsc --noEmit`
  2. `npm.cmd test`
  3. `npm.cmd run build`

## Strict Architectural Boundaries

Keep these layers cleanly separated:

1. **`src/core/`** — Pure TypeScript domain types, seeded PRNG (`rng.ts`), calendar (`time.ts`), typed event bus (`events.ts`), save/migration (`save.ts`), and root `GameEngine` (`gameState.ts`). **Zero Phaser or DOM imports.**
2. **`src/data/`** — Data-driven content definitions (`realms`, `paths`, `regions`, `traits`, `techniques`, `items`, `recipes`, `factions`, `enemies`, `encounters`) and `validator.ts`. Must contain **100% original IP** (no copied characters, locations, or protected terms from *Reverend Insanity* or other works).
3. **`src/systems/`** — Pure simulation modules (`worldGen`, `pathfinding`, `cultivation`, `grotto`, `combat`, `npcSim`, `encounters`, `economy`, `crafting`, `factions`).
4. **`src/phaser/`** — Isometric projection math, procedural ink-and-jade canvas textures, and `WorldScene` renderer with viewport culling and fog-of-war. Never embed gameplay rules in Phaser scenes.
5. **`src/ui/`** — Responsive mobile-first DOM interface wired to `GameEngine` and `EventBus`. Keep all screens connected to live state — no placeholder mock data.

## Adding Content

See [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md). Always run `npm.cmd run validate-content` after editing anything in `src/data/`.

## TypeScript Rules

- Strict mode enabled (`strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- Avoid `any` and unsafe casts (`as never`).
- Keep files modular and readable. Prefer small focused helpers over monolithic scenes/components.

## Verification Checklist

- Zero TypeScript errors (`tsc --noEmit`).
- 100% Vitest tests passing (`npm test`).
- Production build green (`npm run build`).
- If UI/rendering changed, verify both desktop (`1280×720`) and mobile (`390×844`) layouts in a browser.
- Update `docs/HANDOFF.md` and `docs/ROADMAP.md` when completing substantial milestones.
