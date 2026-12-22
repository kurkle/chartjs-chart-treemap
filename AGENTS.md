# Agent rules

## Commits and releases

- Commits follow Conventional Commits. `fix`, `feat`, `perf` and reverts publish
  a release: use them only when what users install changes (`dist`, `exports`,
  `peerDependencies`), otherwise `test`, `docs`, `chore`, `refactor`, `ci`.
- A breaking change publishes a major release: make one only when the issue asks
  for it, and mark it with `!` and a `BREAKING CHANGE:` footer.
- Every commit message reaches the default branch and is a release trigger of its
  own: no "address review" commits, amend instead.
- Never write a bare `#123` in a commit body, since GitHub and the release tooling
  act on references: write the full URL. `Closes #123` goes in the pull request
  body only.
- Never use `--no-verify`. The pre-commit hook runs lint, typecheck, build, tests
  and the docs build and may take minutes. `npm install --ignore-scripts` does
  not enable it, so then run `sh .githooks/pre-commit` yourself.
- Fixes for Chart.js 3 users go to the `4.x` branch; `main` requires Chart.js 4.
- Keep `conventional-changelog-conventionalcommits` on major 9: with 10, release
  notes generation fails only when a release is due, so CI stays green.

## Tests, fixtures and docs

- Run `npm run build` before `npm test`: the integration tests and the benchmark
  load `dist`, so otherwise they test the previous build.
- A changed reference image is a finding to explain in the pull request, never
  something to regenerate silently. `npm run fixtures:update` rewrites, from
  Chromium, the images that fail their comparison.
- Set a fixture's `tolerance` from the difference measured in Chromium and
  Firefox, not by guessing.
- A new directory under `test/fixtures/` runs only after you add a `describe` for
  it in `test/specs/fixtures.spec.js`.
- No test runs the documentation samples: open a changed sample page in a browser
  and use its controls. A new page also needs a `sidebar` entry in
  `astro.config.mjs`.

## Writing

- All text is in English and written for a reader who knows nothing of the task.
