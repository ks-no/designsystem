/**
 * Builds llms.txt and Markdown docs for AI agents into the themes package, at
 * node_modules/@ks-digital/designsystem-themes/dist/llms/. Every project installs themes, so the
 * docs are always there and match the installed version. The docs site only has a short
 * apps/www/public/llms.txt that points here.
 *
 * The files:
 *
 *   llms.txt                    apps/www/llms/intro.md + generated link lists
 *   kom-i-gang/*.md             the setup pages in apps/www/src/kom-i-gang (see GUIDES)
 *   design-tokens/temaer.md     from apps/www/src/design-tokens/Temaer.mdx
 *   komponenter/<name>.md       from the .mdx of KS' own components (ksd.origin 'ks'), and of
 *                               Designsystemet components KS has changed (ksd.changes)
 *   angular-komponenter.md      Angular code for every component (Designsystemet has no Angular)
 *
 * Unchanged Designsystemet components are not repeated: llms.txt links to designsystemet.no.
 * Only changes that affect code count (`ksd.changes`, not `styleChanges`).
 *
 * The data comes from the same files as the Storybook docs: `parameters.ksd` and
 * `parameters.snippets` in the stories, and the prose in the .mdx. The build fails on
 * anything it can't convert, so the Markdown never silently drifts from the docs.
 *
 * Usage: node tools/llms/build.mts <out-dir>
 */
import {
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, posix, relative } from 'node:path'
import { storyNameFromExport, toId } from 'storybook/internal/csf'
import { createServer } from 'vite'
import type { KsdDocsParameters } from '../storybook/docs-parameters.ts'
import type { Example, Framework, Imports } from '../storybook/snippets.ts'

/**
 * The docs site. Links to Storybook stay absolute; links to the pages written here are
 * built with it too, then made relative in `localize`.
 */
const SITE = 'https://design.ksdigital.no'
const DIGDIR = 'https://designsystemet.no'
const ROOT = join(import.meta.dirname, '../..')

const outDir = process.argv[2]
if (!outDir) throw new Error('Usage: node tools/llms/build.mts <out-dir>')

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

interface StoryParameters {
  snippets?: Example
  exampleImports?: Imports
}

interface Story {
  exportName: string
  name: string
  tags: string[]
  parameters: StoryParameters
}

interface Component {
  /** Directory name, e.g. `copy-button` */
  slug: string
  /** Display name, e.g. `Copy Button` */
  name: string
  ksd: KsdDocsParameters
  stories: Story[]
  /** The stories file, relative to the repo root */
  file: string
  /** The docs page in Storybook */
  storybookId: string
}

/** The id of a title's docs page, as Storybook makes it (`Komponenter/Copy Button` → `komponenter-copy-button--docs`) */
const docsId = (title: string) => toId(title, 'docs')

async function loadComponents(): Promise<Component[]> {
  // The stories are TypeScript with the docs' path aliases, so load them like Storybook does.
  // They only build lit templates at import time, so no DOM is needed.
  const server = await createServer({
    configFile: false,
    root: ROOT,
    logLevel: 'error',
    appType: 'custom',
    // No file watcher: this is a one-off build, and Vite would otherwise watch the whole repo
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: {
      alias: {
        '@internal/storybook': join(ROOT, 'tools/storybook'),
        '@internal/docs': join(ROOT, 'apps/www/.storybook'),
      },
    },
  })

  const files = globSync(
    [
      'apps/www/src/komponenter/*/*.stories.ts',
      'packages/web/src/*/*.stories.ts',
    ],
    { cwd: ROOT },
  ).sort()

  try {
    const components: Component[] = []
    for (const file of files) {
      const module = await server.ssrLoadModule(join(ROOT, file))
      const meta = module['default']
      const ksd = meta?.parameters?.ksd as KsdDocsParameters | undefined
      if (!ksd) throw new Error(`${file}: meta has no parameters.ksd`)

      // Stories in packages/web get the "Komponenter" prefix from apps/www/.storybook/main.ts
      const title: string = meta.title.startsWith('Komponenter/')
        ? meta.title
        : `Komponenter/${meta.title}`

      const stories: Story[] = Object.entries(module)
        .filter(([key]) => key !== 'default' && key !== '__namedExportsOrder')
        .map(([exportName, story]) => {
          const s = story as {
            name?: string
            tags?: string[]
            parameters?: StoryParameters
          }
          return {
            exportName,
            name: s.name ?? storyNameFromExport(exportName),
            tags: s.tags ?? [],
            parameters: s.parameters ?? {},
          }
        })

      components.push({
        slug: basename(dirname(file)),
        name: title.split('/').at(-1) as string,
        ksd,
        stories,
        file,
        storybookId: docsId(title),
      })
    }
    return components
  } finally {
    await server.close()
  }
}

// ---------------------------------------------------------------------------
// Code examples
// ---------------------------------------------------------------------------

const LABELS: Record<Framework, string> = {
  html: 'HTML',
  angular: 'Angular',
  react: 'React',
}
const CODE_LANG: Record<Framework, string> = {
  html: 'html',
  angular: 'html',
  react: 'tsx',
}
const IMPORT_LANG: Record<Framework, string> = {
  html: 'js',
  angular: 'ts',
  react: 'tsx',
}

const fence = (lang: string, code: string) =>
  `\`\`\`${lang}\n${code.trim()}\n\`\`\``

const isHtmlOnly = (snippets: Example) =>
  !('angular' in snippets && 'react' in snippets)

function snippetsOf(component: Component, story: Story): Example {
  const snippets = story.parameters.snippets
  if (!snippets) {
    throw new Error(
      `${component.file}: story "${story.exportName}" has no parameters.snippets`,
    )
  }
  return snippets
}

/** The code for one story, per framework, as CodeBlock shows it */
function codeBlock(
  component: Component,
  story: Story,
  {
    frameworks,
    hideImports = false,
    notes = {},
  }: {
    frameworks?: Framework[]
    hideImports?: boolean
    notes?: Partial<Record<Framework, string>>
  } = {},
): string {
  const snippets = snippetsOf(component, story)
  const htmlOnly = isHtmlOnly(snippets)
  const shown: Framework[] = htmlOnly
    ? ['html']
    : (frameworks ?? ['html', 'angular', 'react'])

  return shown
    .map((framework) => {
      const code = (snippets as Partial<Record<Framework, string>>)[framework]
      if (code === undefined) return ''
      const imports = [
        hideImports ? undefined : component.ksd.imports?.[framework],
        story.parameters.exampleImports?.[framework],
      ]
        .filter(Boolean)
        .join('\n')
      const label = htmlOnly
        ? 'HTML (the same in every framework)'
        : LABELS[framework]
      return [
        `${label}:`,
        imports && fence(IMPORT_LANG[framework], imports),
        fence(CODE_LANG[framework], code),
        notes[framework] && `Note (${LABELS[framework]}): ${notes[framework]}`,
      ]
        .filter(Boolean)
        .join('\n\n')
    })
    .filter(Boolean)
    .join('\n\n')
}

function angularApiTable(ksd: KsdDocsParameters): string {
  if (!ksd.angularApi?.length) return ''
  const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
  return [
    '| Name | Type | Default | Description |',
    '| --- | --- | --- | --- |',
    ...ksd.angularApi.map(
      (e) =>
        `| \`${e.name}\` (${e.kind}) | \`${cell(e.type)}\` | ${e.default ? `\`${cell(e.default)}\`` : '–'} | ${cell(e.description)} |`,
    ),
  ].join('\n')
}

const digdirMd = (slug: string) =>
  `${DIGDIR}/no/components/docs/${slug}/overview.md`

/** Stories on the docs page: those not tagged `!autodocs` */
const docsStories = (component: Component) =>
  component.stories.filter((story) => !story.tags.includes('!autodocs'))

// ---------------------------------------------------------------------------
// MDX → Markdown
// ---------------------------------------------------------------------------

/**
 * A small converter for the MDX in this repo, not a general one: it knows the docs blocks
 * we use and throws on anything else. Fenced code and Markdown pass through unchanged.
 */

interface JsxElement {
  tag: string
  /** The attributes, as written */
  attributes: string
  /** Index just after the element */
  end: number
}

/** Reads the JSX element starting at `start` (at its `<`) */
function readElement(source: string, start: number): JsxElement {
  const tag = /^<([A-Za-z][\w.]*)/.exec(source.slice(start))?.[1]
  if (!tag)
    throw new Error(`Not a JSX element: ${source.slice(start, start + 40)}`)

  // The opening tag ends at the first `>` outside `{…}`
  let depth = 0
  let i = start + tag.length + 1
  for (; i < source.length; i++) {
    const c = source[i]
    if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '>' && depth === 0) break
  }
  if (i >= source.length) throw new Error(`Unclosed <${tag}>`)

  const selfClosing = source[i - 1] === '/'
  const attributes = source
    .slice(start + tag.length + 1, selfClosing ? i - 1 : i)
    .trim()
  if (selfClosing) return { tag, attributes, end: i + 1 }

  // Find the matching closing tag, counting nested elements of the same name
  const pattern = new RegExp(`<(/?)${tag}(?=[\\s>/])`, 'g')
  pattern.lastIndex = i + 1
  let open = 1
  for (let m = pattern.exec(source); m; m = pattern.exec(source)) {
    open += m[1] ? -1 : 1
    if (open === 0) {
      const close = source.indexOf('>', m.index)
      return { tag, attributes, end: close + 1 }
    }
  }
  throw new Error(`No closing tag for <${tag}>`)
}

/** The value of `of={Stories.Name}` */
const storyRef = (attributes: string) =>
  /\bof=\{\s*\w+\.(\w+)\s*\}/.exec(attributes)?.[1]

/** The JSX in a CodeBlock note, as Markdown text */
function jsxToText(jsx: string): string {
  const text = jsx
    .replace(/^\s*<>|<\/>\s*$/g, '')
    .replace(/\{'\s*'\}/g, ' ')
    .replace(/<code>([\s\S]*?)<\/code>/g, (_, code) => `\`${code}\``)
    .replace(
      /<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
      (_, href, label) => `[${label.trim()}](${href})`,
    )
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
  // Anything left over is markup this converter doesn't know
  if (/<\/?[A-Za-z][^`]*>|[{}]/.test(text.replace(/`[^`]*`/g, ''))) {
    throw new Error(`Can't convert note to Markdown: ${jsx.trim()}`)
  }
  return text
}

/** `notes={{ html: (…), angular: (…) }}` → text per framework */
function parseNotes(attributes: string): Partial<Record<Framework, string>> {
  const notes: Partial<Record<Framework, string>> = {}
  const keys = /\b(html|angular|react):\s*\(/g
  for (let m = keys.exec(attributes); m; m = keys.exec(attributes)) {
    let depth = 1
    let i = m.index + m[0].length
    for (; i < attributes.length && depth > 0; i++) {
      if (attributes[i] === '(') depth++
      else if (attributes[i] === ')') depth--
    }
    notes[m[1] as Framework] = jsxToText(
      attributes.slice(m.index + m[0].length, i - 1),
    )
    keys.lastIndex = i
  }
  return notes
}

/**
 * Docs page links (`/docs/<id>--docs`) → our Markdown where there is one, else Storybook.
 * Other root-relative links lead nowhere in the copy in node_modules, so they fail.
 */
function rewriteLinks(
  markdown: string,
  mdPages: Map<string, string>,
  fail: (message: string) => never,
): string {
  return markdown.replace(/\]\(\/([^)]*)\)/g, (link, target: string) => {
    const docs = /^(?:\?path=\/)?docs\/([\w-]+--docs)(.*)$/.exec(target)
    if (!docs) return fail(`root-relative link that isn't a docs page: ${link}`)
    const [, id, hash] = docs
    const page = mdPages.get(id)
    return `](${page ? `${SITE}/${page}` : `${SITE}/?path=/docs/${id}`}${hash})`
  })
}

interface MdxContext {
  file: string
  component?: Component
  mdPages: Map<string, string>
}

function mdxToMarkdown(source: string, context: MdxContext): string {
  const { component, file } = context
  // A declaration, not an arrow: TypeScript narrows only after calls to declared functions
  function fail(message: string): never {
    throw new Error(`${file}: ${message}`)
  }
  const pageComponent = (block: string): Component =>
    component ?? fail(`<${block}> outside a component page`)
  const findStory = (attributes: string): Story => {
    const ref = storyRef(attributes)
    if (!ref) fail(`no of={Stories.Name} in ${attributes}`)
    const story = pageComponent('CodeBlock').stories.find(
      (s) => s.exportName === ref,
    )
    return story ?? fail(`no story "${ref}"`)
  }

  const out: string[] = []
  let i = 0
  let inFence = false

  while (i < source.length) {
    const lineEnd = source.indexOf('\n', i)
    const line = source.slice(i, lineEnd === -1 ? undefined : lineEnd)
    const next = lineEnd === -1 ? source.length : lineEnd + 1

    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    if (inFence || /^\s*(```|~~~)/.test(line)) {
      out.push(line)
      i = next
      continue
    }

    // MDX exports are code, with no Markdown to give
    if (/^export\s/.test(line)) fail(`export in an .mdx page: ${line}`)

    // ES imports at the top level (single or multi-line)
    if (/^import\s/.test(line)) {
      const end = /from\s+['"][^'"]+['"];?|^import\s+['"][^'"]+['"];?/m.exec(
        source.slice(i),
      )
      if (!end) fail(`unterminated import: ${line}`)
      i = source.indexOf('\n', i + end.index + end[0].length)
      i = i === -1 ? source.length : i + 1
      continue
    }

    // MDX comments
    if (/^\s*\{\/\*/.test(line)) {
      const end = source.indexOf('*/}', i)
      if (end === -1) fail('unclosed {/* comment */}')
      i = source.indexOf('\n', end)
      const rest = source.slice(end + 3, i === -1 ? undefined : i)
      if (rest.trim())
        fail(`text after {/* comment */} on the same line: ${rest}`)
      i = i === -1 ? source.length : i + 1
      continue
    }

    if (!/^\s*<[A-Za-z]/.test(line)) {
      // In MDX, `{` and a capitalised tag in the text are code, so they can't pass through
      const text = line.replace(/`[^`]*`/g, '')
      if (/(?<!\\)(?:<[A-Z]|<>|\{)/.test(text)) {
        fail(`JSX or an expression in the text: ${line.trim()}`)
      }
      out.push(line)
      i = next
      continue
    }

    const start = i + line.indexOf('<')
    const element = readElement(source, start)
    const elementLineEnd = source.indexOf('\n', element.end)
    const after = source.slice(
      element.end,
      elementLineEnd === -1 ? undefined : elementLineEnd,
    )
    if (after.trim()) fail(`text after <${element.tag}> on the same line`)

    // Left out: Storybook blocks with no content for an agent, and styles for the page itself
    switch (element.tag) {
      case 'Meta':
      case 'Canvas':
      case 'Controls':
      case 'ComponentHeader':
      case 'style':
      case 'link':
        break
      case 'CodeBlock': {
        const story = findStory(element.attributes)
        out.push(
          codeBlock(pageComponent('CodeBlock'), story, {
            hideImports: /\bhideImports\b/.test(element.attributes),
            notes: parseNotes(element.attributes),
          }),
        )
        break
      }
      case 'AngularApi':
        out.push(angularApiTable(pageComponent('AngularApi').ksd))
        break
      case 'ComponentOrigin':
        out.push(originSection(pageComponent('ComponentOrigin')))
        break
      default: {
        // Anything not handled above must be one of these two, so new blocks can't vanish
        // from the Markdown unnoticed.
        if (/^[a-z]/.test(element.tag)) {
          const inner = source.slice(start, element.end)
          // Rendered from data (e.g. `list.map(…)`): can't be static, so link to the page.
          // Only when the list is all the element holds, so no text next to it is lost.
          const mapStart = inner.search(/\{\s*\w+\.map\(/)
          if (mapStart !== -1) {
            let depth = 0
            let mapEnd = mapStart
            for (; mapEnd < inner.length; mapEnd++) {
              if (inner[mapEnd] === '{') depth++
              else if (inner[mapEnd] === '}' && --depth === 0) break
            }
            const rest = inner.slice(0, mapStart) + inner.slice(mapEnd + 1)
            if (rest.replace(/<[^>]*>/g, '').trim()) {
              fail(`text next to a .map() list in <${element.tag}>`)
            }
            const page = component
              ? `${SITE}/?path=/docs/${component.storybookId}`
              : SITE
            out.push(`See the list at ${page}`)
            break
          }
          // Decorative HTML with no text (e.g. an icon link) is left out. Text from an
          // expression (`{label}`) counts as text, so it fails below instead of vanishing.
          const text = inner.replace(/<[^>]*>/g, '')
          if (!text.trim()) break
        }
        fail(`unknown JSX <${element.tag}>: add it to tools/llms/build.mts`)
      }
    }
    i = elementLineEnd === -1 ? source.length : elementLineEnd + 1
  }

  return rewriteLinks(
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    context.mdPages,
    fail,
  )
}

function originSection(component: Component): string {
  const { ksd } = component
  const changes = ksd.changes ?? []
  const lines = ['## Origin', '']
  if (ksd.origin === 'digdir') {
    lines.push(
      `From Designsystemet (Digdir), with KS Digital's themes.${changes.length ? '' : ' Otherwise unchanged.'}`,
    )
    if (ksd.digdir) lines.push('', `Guidelines: ${digdirMd(ksd.digdir)}`)
  } else {
    lines.push(
      'Made by KS Digital. Works with the themes and components from Designsystemet.',
    )
  }
  if (changes.length) {
    lines.push(
      '',
      ksd.origin === 'digdir' ? 'Changed or added by KS:' : 'Worth knowing:',
      '',
      ...changes.map((c) => `- ${c}`),
    )
  }
  if (ksd.source) {
    lines.push(
      '',
      `Source: https://github.com/ks-no/designsystem/tree/main/${ksd.source}`,
    )
  }
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

interface Page {
  /** Path in the output, e.g. `komponenter/copy-button.md` */
  path: string
  title: string
  description: string
  body: string
  /** Pages from the .mdx are Norwegian; text this script writes is English */
  language: 'no' | 'en'
}

/** The first paragraph between the `# Title` and the first `##`, for frontmatter and llms.txt */
function firstParagraph(markdown: string): string {
  const afterTitle = markdown
    .replace(/^[\s\S]*?^# .*$/m, '')
    .replace(/^## [\s\S]*/m, '')
    .replace(/^```[\s\S]*?^```$/gm, '')
  const paragraph = afterTitle
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !/^(#|```|[-*] |\||>|[A-Za-z]+:$)/.test(p))
  return (paragraph ?? '').replace(/\s+/g, ' ')
}

function toPage(
  path: string,
  body: string,
  language: Page['language'] = 'no',
  fallbackDescription = '',
): Page {
  const title = /^# (.+)$/m.exec(body)?.[1]
  if (!title) throw new Error(`${path}: no # heading`)
  const description = firstParagraph(body) || fallbackDescription
  return { path, title, description, body, language }
}

function render(page: Page): string {
  const yaml = (s: string) => JSON.stringify(s)
  return [
    '---',
    `title: ${yaml(page.title)}`,
    `description: ${yaml(page.description)}`,
    `language: ${yaml(page.language)}`,
    '---',
    '',
    page.body,
    '',
  ].join('\n')
}

function angularPage(
  components: Component[],
  componentPages: Map<Component, Page>,
): Page {
  const sections = components
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'))
    .map((component) => {
      const { ksd } = component
      const lines = [`## ${component.name}`, '']
      const page = componentPages.get(component)
      if (ksd.origin === 'ks') lines.push(`KS component.`)
      if (page) lines.push(`Docs: ${SITE}/${page.path}`)
      if (ksd.origin === 'digdir' && ksd.digdir) {
        lines.push(`Guidelines: ${digdirMd(ksd.digdir)}`)
      }
      if (ksd.origin === 'digdir' && ksd.changes?.length) {
        lines.push(
          '',
          'Changed by KS:',
          '',
          ...ksd.changes.map((c) => `- ${c}`),
        )
      }
      const imports = ksd.imports?.angular
      if (imports) lines.push('', fence('ts', imports))

      for (const story of docsStories(component)) {
        lines.push(
          '',
          `### ${component.name}: ${story.name}`,
          '',
          codeBlock(component, story, {
            frameworks: ['angular'],
            hideImports: true,
          }),
        )
      }
      const api = angularApiTable(ksd)
      if (api) lines.push('', `### ${component.name}: Angular API`, '', api)
      return lines.join('\n')
    })

  return toPage(
    'angular-komponenter.md',
    [
      '# Angular components',
      '',
      'Angular code for every component, including those from Designsystemet. Designsystemet has no Angular package, so use this page for Angular code, and designsystemet.no for guidelines and accessibility. Setup: ' +
        `${SITE}/kom-i-gang/angular.md`,
      '',
      'Each component has its own entry point, `@ks-digital/designsystem-angular/<name>`. Components shown only as HTML have no Angular component: use the HTML as it is, with `@ks-digital/designsystem-web` imported.',
      '',
      ...sections.flatMap((s) => [s, '']),
    ].join('\n'),
    'en',
  )
}

const isChanged = (c: Component) =>
  c.ksd.origin === 'digdir' && Boolean(c.ksd.changes?.length)

/** The generated part of llms.txt, below the hand-written intro */
function llmsLinks(
  guides: Page[],
  componentPages: Map<Component, Page>,
  components: Component[],
): string {
  const link = (page: Page) =>
    `- [${page.title}](${SITE}/${page.path}): ${page.description}`
  const byName = (a: Component, b: Component) =>
    a.name.localeCompare(b.name, 'nb')

  const ours = components
    .filter((c) => c.ksd.origin === 'ks')
    .sort(byName)
    .map((c) => componentPages.get(c) as Page)
  const changed = components.filter(isChanged).sort(byName)
  const unchanged = components
    .filter((c) => c.ksd.origin === 'digdir' && !isChanged(c))
    .sort(byName)

  return [
    '## Getting started',
    '',
    ...guides.map(link),
    '',
    '## KS components',
    '',
    'Made by KS Digital. Not in Designsystemet.',
    '',
    ...ours.map(link),
    '',
    '## Designsystemet components changed by KS',
    '',
    'Follow the guidelines on designsystemet.no, but use our page for the code: it has the KS changes, with examples for every framework.',
    '',
    ...changed.flatMap((c) => {
      const page = componentPages.get(c)
      return [
        `### ${c.name}`,
        '',
        ...(page ? [`Code: ${SITE}/${page.path}`] : []),
        ...(c.ksd.digdir ? [`Guidelines: ${digdirMd(c.ksd.digdir)}`] : []),
        '',
        ...(c.ksd.changes ?? []).map((change) => `- ${change}`),
        '',
      ]
    }),
    '## Other Designsystemet components',
    '',
    'Use the docs on designsystemet.no as they are, with our packages and themes:',
    '',
    ...unchanged.map((c) =>
      c.ksd.digdir ? `- [${c.name}](${digdirMd(c.ksd.digdir)})` : `- ${c.name}`,
    ),
    '',
    '## Angular',
    '',
    `- [Angular components](${SITE}/angular-komponenter.md): Angular code for every component, with imports and examples. Designsystemet has no Angular package.`,
    '',
  ].join('\n')
}

/** The release these docs ship with, for `{{version}}` in the intro */
const { version } = JSON.parse(
  readFileSync(join(ROOT, 'packages/themes/package.json'), 'utf-8'),
) as { version: string }

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const components = await loadComponents()

/** KS' own components, and Designsystemet's with code-affecting KS changes, get a page from their .mdx */
const mdxOf = (c: Component) => c.file.replace(/\.stories\.ts$/, '.mdx')
const withPage = components.filter((c) => {
  if (c.ksd.origin !== 'ks' && !isChanged(c)) return false
  if (!existsSync(join(ROOT, mdxOf(c)))) {
    throw new Error(
      `${c.file}: ${c.ksd.origin === 'ks' ? 'KS component' : 'has ksd.changes'}, but no ${basename(mdxOf(c))}`,
    )
  }
  return true
})

const GUIDES = [
  ['apps/www/src/kom-i-gang/Introduksjon.mdx', 'kom-i-gang/introduksjon.md'],
  ['apps/www/src/kom-i-gang/Web.mdx', 'kom-i-gang/web.md'],
  ['apps/www/src/kom-i-gang/Angular.mdx', 'kom-i-gang/angular.md'],
  ['apps/www/src/kom-i-gang/React.mdx', 'kom-i-gang/react.md'],
  ['apps/www/src/design-tokens/Temaer.mdx', 'design-tokens/temaer.md'],
] as const

/** The title in an .mdx page's own `<Meta title="…">` */
const metaTitle = (source: string) =>
  /<Meta\s+title="([^"]+)"/.exec(source)?.[1]

// Storybook docs id → our Markdown page, so links between pages stay in Markdown
const mdPages = new Map<string, string>([
  ...GUIDES.map(([file, path]) => {
    const title = metaTitle(readFileSync(join(ROOT, file), 'utf-8'))
    if (!title) throw new Error(`${file}: no <Meta title="…">`)
    return [docsId(title), path] as [string, string]
  }),
  ...withPage.map(
    (c) => [c.storybookId, `komponenter/${c.slug}.md`] as [string, string],
  ),
])

const guides = GUIDES.map(([file, path]) =>
  toPage(
    path,
    mdxToMarkdown(readFileSync(join(ROOT, file), 'utf-8'), { file, mdPages }),
  ),
)

const componentPages = new Map<Component, Page>()
for (const component of withPage) {
  const file = mdxOf(component)
  const source = readFileSync(join(ROOT, file), 'utf-8')
  componentPages.set(
    component,
    toPage(
      `komponenter/${component.slug}.md`,
      mdxToMarkdown(source, { file, component, mdPages }),
      'no',
      // Designsystemet's component pages often start straight with an example
      (component.ksd.changes ?? []).join(' '),
    ),
  )
}

const pages = [
  ...guides,
  ...componentPages.values(),
  angularPage(components, componentPages),
]

const introSource = readFileSync(join(ROOT, 'apps/www/llms/intro.md'), 'utf-8')
const intro = introSource.replaceAll('{{version}}', version)
const unknown = /\{\{\s*\w+\s*\}\}/.exec(intro)?.[0]
if (unknown)
  throw new Error(`apps/www/llms/intro.md: unknown placeholder ${unknown}`)
const llms = `${intro.trim()}\n\n${llmsLinks(guides, componentPages, components)}`

// Every link to the docs site must point at a page we write, or a Storybook docs page that
// exists: a component's, or an .mdx page with its own <Meta title="…">
const storybookIds = new Set([
  ...components.map((c) => c.storybookId),
  ...globSync('apps/www/src/**/*.mdx', { cwd: ROOT }).flatMap((file) => {
    const title = metaTitle(readFileSync(join(ROOT, file), 'utf-8'))
    return title ? [docsId(title)] : []
  }),
])
const written = new Set(pages.map((p) => `${SITE}/${p.path}`))
for (const [name, text] of [
  ['llms.txt', llms],
  ...pages.map((p) => [p.path, p.body]),
]) {
  for (const [url] of text.matchAll(
    /https:\/\/design\.ksdigital\.no\/[^\s)>"'`]*/g,
  )) {
    const bare = url.replace(/#.*$/, '')
    if (bare.endsWith('.md') && !written.has(bare)) {
      throw new Error(`${name}: link to a page that isn't generated: ${url}`)
    }
    const id = /\?path=\/docs\/([^#]+)/.exec(bare)?.[1]
    if (id && !storybookIds.has(id)) {
      throw new Error(
        `${name}: link to a Storybook page that doesn't exist: ${url}`,
      )
    }
  }
}

/**
 * Links to our own pages become relative, so an agent reads the copy next to it (the
 * installed version). Storybook links stay absolute.
 */
function localize(text: string, from: string): string {
  return text.replace(
    /https:\/\/design\.ksdigital\.no\/((?:[\w-]+\/)*[\w-]+\.md|llms\.txt)/g,
    (_, path: string) => posix.relative(posix.dirname(from), path),
  )
}

for (const page of pages) {
  const target = join(outDir, page.path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, localize(render(page), page.path))
}
mkdirSync(outDir, { recursive: true })
writeFileSync(
  join(outDir, 'llms.txt'),
  `${localize(llms, 'llms.txt').trim()}\n`,
)

console.log(
  `✅ llms.txt and ${pages.length} Markdown pages in ${relative(process.cwd(), outDir) || '.'}`,
)
