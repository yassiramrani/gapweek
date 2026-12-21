import { readFile, writeFile } from 'node:fs/promises'
const read = (f) => readFile(new URL(f, import.meta.url), 'utf8')
const sample = JSON.stringify(JSON.parse(await read('sample.json'))).replaceAll('<', '\\u003c')
const engine = (await read('engine.mjs')).replace(/^export /gm, '')
const app = (await read('app.mjs'))
  .replace(/^import[^;]*?from ['"]\.\/engine\.mjs['"];?/, '')
  .replace(/null\s*\/\* bundled sample \*\//, () => sample)
if (!app.includes(sample) || app.includes("from './engine.mjs'"))
  throw Error('Check portable bundle inputs')
const css = await read('style.css')
const html = (await read('index.html'))
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => '<style>' + css + '</style>')
  .replace(
    '<script type="module" src="app.mjs"></script>',
    () => '<script type="module">' + engine + '\n' + app + '</script>',
  )
if (!html.includes(app) || !html.includes(css)) throw Error('Template assets missing')
for (const file of ['GapWeek.html', 'docs/index.html'])
  await writeFile(new URL(file, import.meta.url), html)
