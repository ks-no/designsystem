# KS Digital designsystem

> KS Digital's design system builds on Designsystemet from Digdir (designsystemet.no). It adds KS themes, its own components and an Angular package.

This file is for AI assistants writing code against the design system. It only covers how we differ from Designsystemet. Everything else is on designsystemet.no.

These docs ship with `@ks-digital/designsystem-themes` {{version}}, so they match the installed version. The Markdown pages they link to are in the same folder, and their prose is in Norwegian.

## Read Designsystemet first

Guidelines, patterns, accessibility and component APIs (HTML and React) are on designsystemet.no. Start with https://designsystemet.no/llms.txt, and read the relevant component page before using a component.

When following its docs, replace the packages with ours:

| In Designsystemet's docs             | Use instead                                                 |
| ------------------------------------ | ----------------------------------------------------------- |
| `@digdir/designsystemet-css` + theme | `@ks-digital/designsystem-themes` (`base.css` + a KS theme) |
| `@digdir/designsystemet-web`         | `@ks-digital/designsystem-web`                              |
| `@digdir/designsystemet-react`       | `@ks-digital/designsystem-react`                            |
| (none)                               | `@ks-digital/designsystem-angular`                          |

- Never install or import `@digdir/designsystemet-*` directly. Our packages depend on them, pinned to versions we have tested. `@ks-digital/designsystem-web` includes all of `@digdir/designsystemet-web`, so import ours only.
- Class names and attributes from Designsystemet (`ds-button`, `data-variant`, `data-color` etc.) are unchanged. Our own components use the `ksd-` prefix or their own `data-` attributes.
- Angular: use the `ksd-*` selectors and one entry point per component, e.g. `import { Button } from '@ks-digital/designsystem-angular/button'`.

## Use the patterns

Designsystemet's patterns apply to KS Digital's services too. Before building a page or flow, check whether a pattern covers it (for example forms, error messages, required and optional fields, button placement or consent), and follow it: https://designsystemet.no/no/patterns.md

The patterns explain when and why. The component pages explain how.

## Themes

Install `@ks-digital/designsystem-themes`, and import `base.css` and one theme:

```css
@import url('@ks-digital/designsystem-themes/base.css');
@import url('@ks-digital/designsystem-themes/ksdigital.css');
```

The available themes are the `.css` files in the package's `exports` (see its `package.json`). Tailwind versions end in `.tailwind.css`. All themes use the Inter font, which the application must load. Use only the theme's colours (`data-color`, `--ds-*` tokens), never custom ones.

## Rules

- Check the project's installed packages, their versions and its framework before writing code. Follow the project's existing setup rather than installing every package.
- Do not guess the design system's API. Use the components, imports, attributes and tokens documented here, on designsystemet.no or in the installed packages' types. If something is missing, build it from documented parts, or ask.
- Follow the links below rather than guessing URLs.
- Components work without JavaScript as far as possible. Keep semantic HTML, keyboard support, labels and focus management.

Source: https://github.com/ks-no/designsystem. Questions: `fiks@ksdigital.no` or the Slack channel `#designsystem`.
