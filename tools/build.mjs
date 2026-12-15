// Bundle the module graph and embedded assets without a package manager or web server.
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {plates} from '../src/plates.js'
import {folio} from '../src/folio.js'
import {atlas} from '../src/atlas.js'
const sources={},assets={}
async function collect(path){
  if(path in sources)return
  const raw=await readFile(path,'utf8')
  const deps=[]
  sources[path]=raw.replace(/\bfrom\s*(['"])(\.\.?\/[^'"]+\.js)\1/g,(_,q,dep)=>{
    const key=join(dirname(path),dep)
    deps.push(key)
    return 'from "house:'+key+'"'
  })
  for(const dep of deps)await collect(dep)
}
await collect('src/main.js')
const files=await readdir('assets',{recursive:true})
for(const file of files){
 if(file==='folios.bin'&&files.includes('leaves.gz'))continue
 if(file==='relief.jpg'||!/\.(jpg|glb|gz|bin)$/.test(file))continue
 const mime=file.endsWith('jpg')?'image/jpeg':'application/octet-stream'
 assets[file]='data:'+mime+';base64,'+(await readFile('assets/'+file)).toString('base64')
}
const entry=await readFile('index.html','utf8')
const code='window.assets='+JSON.stringify(assets)+';const js='+JSON.stringify(sources).replaceAll('<','\\u003c')+`;
const imports={}
for(const [file,src] of Object.entries(js))imports['house:'+file]=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
const map=document.createElement('script')
map.type='importmap'
map.textContent=JSON.stringify({imports})
document.head.append(map)
import('house:src/main.js').catch(e=>document.querySelector('#loading p').textContent=e.message)`
let css=await readFile('style.css','utf8')
for(const name of ['rag','portico']){
 const art=await readFile('assets/'+name+'.svg')
 css=css.replaceAll('assets/'+name+'.svg','data:image/svg+xml;base64,'+art.toString('base64'))
}
const output=entry.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
 .replace('<script type="module" src="src/main.js"></script>',()=>'<script>'+code+'</script>')
await writeFile('The House.html',output)
const gallery=await readFile('tools/plates.html','utf8')
for(const [file,collection,label,other,link] of [
 ['index',plates,'Vedute','Fifty halls in ink','ink'],
 ['ink',folio,'Fifty halls in ink','Colour plates','index']
]){
 const catalogue=Object.entries(collection).map(([key,[title,[i]]])=>[key,title,atlas[i].name])
 const html=gallery.replace('/*PLATES*/',()=>JSON.stringify(catalogue).replaceAll('<','\\u003c'))
   .replaceAll('<!--TITLE-->',label).replace('<!--OTHER-->',other).replace('OTHER.html',link+'.html')
 await writeFile('views/'+file+'.html',html)
}
console.log('The House.html',Object.keys(sources).length,'modules,',Object.keys(assets).length,'assets')
