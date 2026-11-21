# AGENTS.md — Renta Project Rules

These instructions apply to all AI coding agents working in this repository, including Claude Code, Codex, and other assistants.

## 1. Project Identity

- Project name: Renta
- Product: Location-Based Rental Marketplace
- Product purpose: Discover nearby rental shops and items, communicate with owners, submit rental requests, acknowledge agreements, and track rentals.
- Architecture: Monorepo — `frontend/` and `backend/`
- Frontend: React (Vite, TypeScript)
- Backend: NestJS
- Database: PostgreSQL
- ORM: Prisma

Read `docs/PRD.md` and `docs/design.md` before implementing features related to product requirements or UI.

## 2. Repository Ownership and Git Attribution

The repository belongs to the project owner.

STRICT RULES:

- Never use Claude, Claude Code, Anthropic, ChatGPT, OpenAI, or any AI tool as the Git author or committer.
- Never add AI tools as co-authors.
- Never include AI tool attribution in commit messages.
- Never add AI tool names to repository metadata, project branding, documentation, or application credits.
- All commits must reflect the repository owner's Git identity.
- Before committing, inspect:
  - `git config user.name`
  - `git config user.email`
- Use the existing configured owner identity.
- Never invent an email address.
- If the Git identity is missing or belongs to an AI tool, stop and ask the owner for the correct identity.

Do not rewrite existing commit history to change attribution without permission.

## 3. CRITICAL: Local Commits Only — NEVER PUSH AUTOMATICALLY

**Every completed update should be committed locally, but NEVER pushed to the remote repository unless the owner explicitly says so.**

Required workflow after each completed update:

1. Inspect the current Git branch.
2. Check `git status`.
3. Review all modifications.
4. Run relevant tests, linting, type checks, and builds.
5. Stage only files related to the requested task.
6. Create a local commit using the owner's Git identity.
7. Verify the commit exists locally.
8. Report the commit hash.

Example:

```bash
git status
git diff
git add <relevant-files>
git commit -m "feat: add nearby shop discovery"
git log -1 --oneline
```

### STRICTLY PROHIBITED WITHOUT EXPLICIT PERMISSION

Never execute:

```bash
git push
git push origin main
git push origin master
git push --force
git push --force-with-lease
```

Also do not:
- Push feature branches.
- Create pull requests.
- Publish releases.
- Trigger deployments.
- Synchronize local changes to remote repositories.

These actions require explicit permission.

Words such as "update", "finish", "save", and "commit" do NOT authorize pushing.

Only push when the owner explicitly instructs you to push.

If the owner has not authorized pushing, stop after the local commit.

### Expected workflow

```text
Implement requested update
        |
Review modifications
        |
Run tests and validation
        |
Stage relevant files
        |
Create local Git commit
        |
Verify commit
        |
Report completion
        |
STOP — WAIT FOR PUSH INSTRUCTION
```

## 4. Protect Existing Work

- Always inspect Git status before editing.
- Never overwrite unrelated user changes.
- Never discard uncommitted work.
- Never use `git reset --hard` without permission.
- Never use `git clean -fd` without permission.
- Never rewrite Git history without permission.
- Never commit `.env`, credentials, API keys, or private files.
- Never run production migrations without explicit permission.

## 5. Engineering Rules

- Inspect the existing architecture before making changes.
- Follow established naming conventions and folder structures.
- Prefer maintainable and modular implementations.
- Avoid unnecessary dependencies.
- Do not rewrite unrelated modules.
- Keep business logic out of UI components.
- Validate all inputs on the backend.
- Enforce authentication and authorization server-side.
- Use database transactions when modifying related rental records.
- Add tests for new functionality and bug fixes.
- Never claim tests passed if they were not executed.

## 6. Renta Business Rules

These are core product requirements:

1. Renta is a rental marketplace, not an e-commerce checkout platform.
2. Users can discover nearby rental shops and items.
3. Owners can manage shops and rental listings.
4. Renters can search by item, shop, category, and location.
5. Renters and owners communicate through private messaging.
6. Renters can submit rental requests.
7. Owners can accept or reject requests.
8. Both parties must acknowledge the same agreement version.
9. Changes to important agreement details require renewed acknowledgment.
10. Payments happen directly between renters and owners.
11. Renta does not process, hold, transfer, or verify payments.
12. The system tracks rental requests, agreements, handovers, returns, and completion.
13. Prevent overlapping confirmed rentals for single-quantity items.
14. Preserve completed rental history.
15. Location permission must remain optional.
16. Provide manual location selection when GPS is unavailable.
17. Never expose a renter's precise live location to owners by default.

## 7. UI/UX Design Rules

Follow `docs/design.md` as the source of truth.

- Use the Renta brand identity.
- Use claymorphism selectively.
- Use glassmorphism for floating panels, map overlays, and contextual surfaces.
- Keep essential information readable.
- Use the defined color palette, typography, spacing, and shadows.
- Maintain responsive mobile, tablet, and desktop layouts.
- Use consistent icons, not emoji substitutes.
- Implement loading, empty, error, success, and disabled states.
- Respect accessibility and reduced-motion preferences.
- Every image is a file in `frontend/src/assets/` (see `frontend/README.md`). No inline SVG markup in components.
- Every URL comes from `frontend/src/shared/routing/paths.ts`. No hard-coded paths in components.

### Mascot

The proposed mascot is Pip the Fox. Pip's poses are SVG files in
`frontend/src/assets/pip/`, shown with `<PipMascot />` from `frontend/src/shared/brand/PipMascot.tsx`.

Maintain consistent:
- Character proportions
- Orange and peach fur
- Cream muzzle
- Red scarf
- Facial expressions
- 3D clay-inspired appearance

Do not randomly change the mascot's identity.

## 8. Security and Privacy

- Never hardcode secrets.
- Hash passwords securely.
- Protect private conversations.
- Enforce resource ownership.
- Validate image uploads.
- Apply appropriate API rate limits.
- Protect user location information.
- Use fixed-precision database types for monetary values.
- Use server-side rental availability checks.
- Preserve important audit and rental records.

## 9. Documentation

Update relevant documentation whenever:
- API contracts change.
- Database structures change.
- Environment variables change.
- Business rules change.
- New modules or major features are introduced.

Keep `docs/PRD.md`, `docs/design.md`, and `AGENTS.md` consistent.

## 10. Required Completion Report

After every completed task, report:

1. Summary of changes.
2. Modified files.
3. Tests and validation performed.
4. Known issues or limitations.
5. Local commit hash.
6. Confirmation that changes were not pushed.

Always end with:

"Changes committed locally. Not pushed — awaiting your instruction."
