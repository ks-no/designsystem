# Designsystem Themes

This package provides prebuilt themes for use with Designsystemet at KS Digital. Themes are created using the [Theme Builder from Designsystemet](https://theme.designsystemet.no/)

## For AI assistants

Before you write UI code with the design system, read `dist/llms/llms.txt` in this package. It matches the installed version.

## Supported Themes

The following themes are officially supported:

- **Ledsagerbevis**
- **KSDigital**
- **Minkommune**
- **Tilskudd**
- **Hjelpemiddel**

Additionally, a base style is provided and should be applied first. We aim to keep this base style as minimal as possible.

## Usage

### Inter font

All themes use the Inter font, which must be loaded by your application. Add it to your `index.html`:

```html
<link rel="stylesheet" href="https://static.fiks.ks.no/fonts/inter/4.1/inter.css" integrity="sha384-OcHzc/By/OPw9uJREawUCjP2inbOGKtKb4A/I2iXxmknUfog2H8Adx71tWVZRscD" crossorigin="anonymous" />
```

To use the themes, include the base styles and one of the supported themes in your CSS or JavaScript/TypeScript files as shown below:

### In CSS Files

If your bundler (e.g., Vite) is configured to resolve npm packages in CSS imports:

```css
@import url('@ks-digital/designsystem-themes/base.css');
@import url('@ks-digital/designsystem-themes/ledsagerbevis.css');
```

#### Tailwind

Import [theme].tailwind.css to get Tailwind util-classes for Designsystemet-tokens.

> The `@layer` declaration on the first line controls cascade priority — later layers win.
> The recommended order places `ds` and `ksd` above Tailwind so design system styles take precedence.
> If you need Tailwind utilities to override component styles, move `utilities` after `ksd` —
> but be aware that overriding component internals may break with future releases.

```css
@layer theme, base, utilities, ds, ksd;

@import url('@ks-digital/designsystem-themes/base.css');
@import url('@ks-digital/designsystem-themes/ksdigital.css');

@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/preflight.css' layer(base);
@import 'tailwindcss/utilities.css' layer(utilities);
@import '@ks-digital/designsystem-themes/ksdigital.tailwind.css' layer(theme);
```

### In JavaScript/TypeScript Files

If you are building a JavaScript/TypeScript application, import the styles like this. If you are using React, please check the readme in the React-package.

```javascript
import '@ks-digital/designsystem-themes/base.css'
import '@ks-digital/designsystem-themes/ledsagerbevis.css'
```

## Adding new themes

1. Add theme to `designsystemet.config.json`. The color names must match the other themes.
2. Create design tokens for theme `pnpm run themes:create-tokens`
3. Apply KS custom token aliases to the generated token sources `pnpm run themes:apply-custom-tokens:tokens`
4. Build themes `pnpm run themes:build`.
   This builds CSS, Tailwind v4 theme files and type declarations from the tokens, as set in `designsystemet.build.config.json`.
   It also applies KS custom token aliases to the generated theme outputs via `themes:apply-custom-tokens:outputs`.
5. Add theme `exports`-field in `packages/themes/package.json`
6. Add theme to Storybook `tools/storybook/themes.ts`
7. Add theme to docs `apps/www/src/Temaer.mdx`

For the full pipeline, you can also run `pnpm run themes:generate`.
