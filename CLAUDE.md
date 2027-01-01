# Working on Underdeep

George directs, writes and playtests. Claude leads the project and does the work. `README.md` says how the game is built; read the part you are about to change. `GUIDELINE.md` is the standard for how the interface, places, characters and creeps should look, how fast the game has to run and how tidy the code is kept.

## Checks

- `npm test` runs the rules, balance and replay tests (about 45 seconds). While working, run one file: `npx vitest run test/work.test.ts`.
- `npm run build` checks the types and makes the page.
- A new page is built from the pieces in `src/ui/book/`, and a new place, character or creep is measured with `tools/standard.mjs`. Both are in `GUIDELINE.md`.
- Something new to draw, make or fetch is measured with `node tools/speed.mjs` after a build. The allowed numbers are in `GUIDELINE.md`, under Speed.
- Anything that can be seen has to be looked at in the running game, moving, before it is called done.

## Staying in step

- Start from live, `claude/project-thread-rsskya`. Merge live in again before asking to go live, and at least once a day.
- `npm run touched` lists the systems a branch alters and any unfinished branch that changes the same files. Run it when you have a plan, and again before going live.
- Altering a system another thread is handling? Tell that thread what changes, before you do it. Who handles what is in project memory, `/channel_private/systems.md`.
- Never build on a branch that is not live. If you need another thread's work, get it live first.
- `stage.ts`, `engine.ts`, `data.ts`, `main.ts`, `panel.ts` and `kit.ts` are shared by everyone. Put new work in a file of its own and keep the change there to a few lines.

## Going live

1. One branch at a time. Merge live in, then run the tests and the build.
2. Add the next version at the top of `CHANGELOG.md`, in words George would use, ending with a line that starts "To try:" and says what to look at. Something new is 0.15, a repair is 0.14.1. If the number is taken by now, take the next.
3. Mark the pull request ready once George has said yes to it. A draft may lack a version; a ready one may not.
4. Merge. The page is published only if the version is new, and the release page is made by itself.
5. Bring `/channel_private/current-version.md` up to date, and free your line in `systems.md`.

To undo a version, revert its merge and release that as a new version. Check first that a save made in the newer one still opens.
