# KS Digital designsystem

> KS Digital's design system builds on Designsystemet from Digdir (designsystemet.no). It adds KS themes, its own components and an Angular package.

This file is for AI assistants that write code with the design system. It covers only how we differ from Designsystemet. Everything else is on designsystemet.no.

These docs ship with `@ks-digital/designsystem-themes` {{version}}, so they match the installed version. The Markdown pages they link to are in the same folder, and their prose is in Norwegian.

## Read Designsystemet first

Guidelines, patterns, accessibility and component APIs (HTML and React) are on designsystemet.no. Start with https://designsystemet.no/llms.txt. Before you use a component, read its component page.

When you follow its docs, replace its packages with ours:

| In Designsystemet's docs             | Use instead                                                 |
| ------------------------------------ | ----------------------------------------------------------- |
| `@digdir/designsystemet-css` + theme | `@ks-digital/designsystem-themes` (`base.css` + a KS theme) |
| `@digdir/designsystemet-web`         | `@ks-digital/designsystem-web`                              |
| `@digdir/designsystemet-react`       | `@ks-digital/designsystem-react`                            |
| (none)                               | `@ks-digital/designsystem-angular`                          |

- Never install or import `@digdir/designsystemet-*` directly. Our packages depend on them and pin them to versions that we tested. `@ks-digital/designsystem-web` includes all of `@digdir/designsystemet-web`, so import ours only.
- Class names and attributes from Designsystemet (`ds-button`, `data-variant`, `data-color` etc.) are unchanged. Our own components use the `ksd-` prefix or their own `data-` attributes.
- Angular: use one entry point per component, e.g. `import { Button } from '@ks-digital/designsystem-angular/button'`. Many components are attributes/directives on a native element, `<button ksd-button>`. The Angular page below shows the selector and the markup for each one.

## Use the patterns

Designsystemet's patterns apply to KS Digital's services too. The patterns are at https://designsystemet.no/no/patterns.md. Before you build a page or a flow, check if a pattern covers it (for example forms, error messages, required and optional fields, button placement or consent). If a pattern covers it, follow that pattern.

The patterns explain when and why. The component pages explain how.

## Themes

Install `@ks-digital/designsystem-themes`, and import `base.css` and one theme:

```css
@import url('@ks-digital/designsystem-themes/base.css');
@import url('@ks-digital/designsystem-themes/ksdigital.css');
```

The available themes are the `.css` files other than `base.css` in the package's `exports` (see its `package.json`). `forvaltning.css` is the old name for `ksdigital.css` and its the same, so prefer `ksdigital.css`. Tailwind versions end in `.tailwind.css`. All themes use the Inter font, which the application must load. Use only the theme's colours (`data-color`, `--ds-*` tokens), never custom ones.

## Rules

- Before you write code, check the project's framework, its installed packages and their versions. Use the setup that the project has. Do not install every package.
- Do not guess the design system's API. Use the components, imports, attributes and tokens documented here, on designsystemet.no or in the installed packages' types. If something is missing, build it from documented parts, or ask.
- Use the links below. Do not guess URLs.
- Components work without JavaScript as far as possible. Keep semantic HTML, keyboard support, labels and focus management.

Source: https://github.com/ks-no/designsystem. Questions: `fiks@ksdigital.no` or the Slack channel `#designsystem`.
