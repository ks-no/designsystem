# KS Digital Designsystem for Angular

> ⚠ This library is currently experimental. However, we actively use and test it in internal applications, and we strive to keep it stable at all times.

This library provides Angular components for KS Digital, designed to align closely with the components from [Designsystemet.no](https://www.designsystemet.no/komponenter).

## For AI assistants

Before you write UI code with this package, read `node_modules/@ks-digital/designsystem-themes/dist/llms/llms.txt`. It matches the installed version.

## Installation

Install the required packages using your preferred package manager:

```bash
pnpm add @ks-digital/designsystem-angular @ks-digital/designsystem-themes
```

## Setup

### 1. Include the Inter Font

Add the Inter font to your `index.html`:

```html
<link rel="stylesheet" href="https://static.fiks.ks.no/fonts/inter/4.1/inter.css" integrity="sha384-OcHzc/By/OPw9uJREawUCjP2inbOGKtKb4A/I2iXxmknUfog2H8Adx71tWVZRscD" crossorigin="anonymous" />
```

### 2. Import Base Styles and Themes

Import the base styles and the theme you want to use in your application:

```css
@import url('@ks-digital/designsystem-themes/base.css');
@import url('@ks-digital/designsystem-themes/ksdigital.css');
```

### 3. Use Components

```ts
import { Button } from '@ks-digital/designsystem-angular'

@Component({
  imports: [Button],
  template: `
  <button ksd-button>
    Click me
  </button>
  `,
})
```

## Example

A complete example setup is available in the `angular-demo` located under the `apps` folder.

## Development

`pnpm nx run @ks-digital/designsystem-angular:storybook`

## Update snapshots

In folder `apps/angular-demo-e2e`:
`docker compose run --rm update-snapshots`
