import {readFile,writeFile} from 'node:fs/promises'
const read=f=>readFile(new URL(f,import.meta.url),'utf8')
const code=(await read('engine.mjs')).replaceAll('export ','')+'\n'+(await read('app.mjs')).replace(/^import .+\r?\n/,'').replace('version=0,stored','version=0,stored='+await read('sample.json'))
await writeFile(new URL('GapWeek.html',import.meta.url),(await read('index.html')).replace('<link rel="stylesheet" href="style.css">','<style>'+await read('style.css')+'</style>').replace('<script type="module" src="app.mjs"></script>',()=>'<script type="module">'+code+'</script>'))

