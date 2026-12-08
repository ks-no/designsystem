# Contributing

## Setup

Use the Node and pnpm versions in `package.json` (`engines` and
`packageManager`).

```bash
pnpm install
pnpm nx storybook www   # docs Storybook
```

Common commands, run per project or with `affected` as CI does:

```bash
pnpm nx test @ks-digital/designsystem-web
pnpm nx affected -t lint test build
pnpm nx format:write
pnpm e2e                # visual tests in Docker
```

## Repo layout

| Path                | What                                                      |
| ------------------- | --------------------------------------------------------- |
| `packages/themes`   | CSS and design tokens, on top of Designsystemet           |
| `packages/web`      | Framework-agnostic behaviour, plus docs for KS components |
| `packages/react`    | React components                                          |
| `packages/angular`  | Angular components                                        |
| `apps/www`          | The docs Storybook                                        |
| `apps/*-demo(-e2e)` | Demo apps and their Playwright tests                      |

## Adding a component

Use Designsystemet's component if it has one. Build our own only for needs it
doesn't cover.

Read [`packages/web/AGENTS.md`](packages/web/AGENTS.md) first: components start
from HTML that works without JavaScript, and scripts only add to it.

1. **CSS** in `packages/themes/src/ksd/<name>.css`, imported in
   `ksd/index.css`, inside `@layer ksd`.
2. **Behaviour**, if any, in `packages/web/src/<name>/<name>.ts`, exported from
   `src/index.ts`, with a `<name>.spec.ts`.
3. **Docs** next to it: `<name>.mdx`, `<name>.stories.ts` and
   `<name>.examples.ts`. Storybook in `apps/www` picks these up under
   "Komponenter". Docs are written in Norwegian.
4. **Visual test**: a `<section>` in `apps/web-demo/index.html` showing each
   state, with its `<h2>` added to `sections` in
   `apps/web-demo-e2e/src/app.spec.ts`. Generate the snapshots with
   `pnpm e2e:web:update-snapshots` (in Docker, so they match CI) and commit
   them.
5. **Docs for AI assistants**: set `ksd.origin` in the stories, and give
   `parameters.snippets` from `<name>.examples.ts` to every story that is shown in a
   `<CodeBlock>` or is not tagged `!autodocs`. The Angular page for agents shows all
   stories without `!autodocs`.
   [`tools/llms/build.mts`](tools/llms/build.mts) turns these and the `.mdx`
   into `llms.txt` and a Markdown page, for AI agents in the projects that use
   us. It ships in the themes package (`dist/llms/`), so it matches the installed
   version. The docs site only has a short, hand-written
   [`apps/www/public/llms.txt`](apps/www/public/llms.txt) that points to it.
   The build fails on JSX it can't convert or a missing snippet. Check the
   output with
   `pnpm nx run @ks-digital/designsystem-themes:build` (in
   `packages/themes/dist/llms`).

`packages/web/src/copy-button/` has all of the above.

## Changing a component

Keep the docs for AI assistants in step, since agents in other projects follow them:

- Changed how a Designsystemet component works for us, in a way that affects
  code? Add or update `ksd.changes` in its stories, and show the change in its
  `.mdx` with a `<CodeBlock>`. The component then gets its own Markdown page,
  with code for every framework, and `llms.txt` lists the changes. The build
  fails if it has no `.mdx`.
- Changed only how it looks, in the themes CSS (padding, colours …)? Use
  `ksd.styleChanges` instead. It shows under "Opphav" but not in `llms.txt`,
  since code needs nothing different.
- Changed an API, selector or import? Update `<name>.examples.ts` in every
  framework. The docs and the Markdown both use it.
- Changed packages or setup (a renamed package, a new Designsystemet
  dependency)? Update the hand-written
  [`apps/www/llms/intro.md`](apps/www/llms/intro.md) too. It does not list the
  themes: it tells agents to read the `exports` in `packages/themes/package.json`.
  A new theme still needs a line in `Temaer.mdx`. Unlike the rest of
  the docs, it is in English: it is instructions for agents, and they follow
  English best, with fewer tokens.

## Commits and pull requests

Commit messages follow
[Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
`docs:` …). commitlint checks them, and the changelog is generated from them.

Fill in the PR template. CI runs format, lint, build, test and e2e on affected
projects.

## Releasing

On `main`, check the output with `--dry-run` first:

```bash
pnpm nx release --skip-publish --specifier prerelease --preid alpha --dry-run
```

This generates changelogs, bumps versions, pushes to `main`, and creates a git
tag and a GitHub release. The [publish pipeline](.github/workflows/publish.yml)
then publishes the packages to npm.
