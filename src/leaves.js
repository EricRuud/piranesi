import {bindingKey,storedKey,unseal} from './binding.js'
// Page numbers in this concordance refer to the supplied printed edition.
// The manuscripts have their own pagination, which survives inside the entries.
const shelf=[
 ['Journal 1','December 2011 – June 2012 · formerly 21',[[106,'Stanley Ovenden'],[117,'James Ritter'],[164,'The publications list']]],
 ['Journal 2','June – November 2012 · formerly 22 · last ten pages torn out',[[113,'Sylvia D’Agostino'],[164,'Biographical notice'],[167,'Dr Ketterley'],[169,'The numbered scrap']]],
 ['Journal 3','November 2012, relabelled · Weeping and Wailing to the Coral Halls · first 32 pages torn out',[[13,'The altered label'],[169,'The torn leaves'],[173,'The reassembled account']]],
 ['Journal 4','Coral Halls to the Constellations',[[13,'The dates on the cover'],[15,'Two ways of naming years']]],
 ['Journal 5','The Constellations to the year of counting the Dead',[[14,'The dates on the cover'],[10,'The Dead']]],
 ['Journal 6','Counting the Dead to the fall of the ceilings',[[14,'The dates on the cover'],[34,'The Drowned Halls']]],
 ['Journal 7','The year of the fallen ceilings',[[14,'The dates on the cover'],[5,'The levels of the House']]],
 ['Journal 8','The journey west · first day to the fifteenth of the tenth month',[[14,'The dates on the cover'],[5,'The extent of the journey']]],
 ['Journal 9','The journey west to the fourth day of the fifth month of the Albatross',[[3,'The joining of the Tides'],[14,'The dates on the cover'],[26,'The silence in winter']]],
 ['Journal 10','From the fifth day of the fifth month of the Albatross',[]],
 ['Index','References in the surviving journals',[[14,'The arrangement of the Index'],[102,'The Prophet'],[104,'Under O'],[164,'Under R'],[166,'The Other']]],
 ['Table of Tides','Observations in the journals',[[3,'Three Tides'],[36,'First attempts at prediction'],[154,'The Great Flood'],[198,'Wave']]],
 ['Catalogue of Statues','Descriptions in the journals',[[5,'The scale of the Statues'],[15,'The Faun'],[58,'The Western Halls'],[78,'The Minotaurs']]],
 ['Loose leaves','The fragments and the later entries',[[170,'The reconstructed pages'],[173,'15 November 2012'],[233,'26 November 2018'],[237,'27 November'],[240,'28 November'],[241,'29 November'],[243,'30 November'],[244,'1 December']]]
]
export function contents(pages){
 const entries=[]
 for(const [number,text] of Object.entries(pages)){
   const p=Number(number)
   if(p<5||p>230)continue
   const lines=text.split('\n\n')
   for(let j=1;j<lines.length;j++){
      if(/^(?:(?:second|third|fourth) )?entry for the /i.test(lines[j]))entries.push([p,lines[j-1]])
   }
 }
 return shelf.map(([title,label,links],i)=>({title,label,links:i===9?entries:links}))
}
const normalize=s=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
export function matches(pages,query){
 const needle=normalize(query.trim())
 if(!needle)return []
 return Object.entries(pages).flatMap(([key,text])=>{
   const line=normalize(text),i=line.indexOf(needle)
   if(i<0)return []
   const start=Math.max(0,i-31)
   return [[+key,(start?'…':'')+text.replace(/\s+/g,' ').slice(start,i+needle.length+48)+'…']]
 })
}
const storage='house.satchel.v1'
const $=id=>document.getElementById(id)
export function manuscripts(){
 let pages,books,loading,volume=9,number=5,scale=20
 const leaf=$('leaf'),list=$('leafList'),query=$('findLeaf'),select=$('volume')
 function remember(){
   try{localStorage.setItem(storage,JSON.stringify([volume,number,scale]))}catch{}
 }
 function button(label,handler,parent){
   const b=document.createElement('button')
   b.textContent=label;b.onclick=handler;parent.append(b)
   return b
 }
 function catalogue(){
   list.innerHTML=''
   const finding=query.value.trim()
   const links=finding?matches(pages,finding):books[volume].links
   $('binding').textContent=finding?links.length+' matching pages':books[volume].label
   $('provenance').textContent=finding?'Across all notebooks':volume<3?'Extracts quoted in the later journal':volume<8?'The novel gives the cover dates. Related passages follow.':volume===8?'The closing entry and later recollections':''
   for(const [p,title] of links){
     const b=button(title,()=>read(p,title),list)
     b.dataset.page=String(p)
     b.setAttribute('aria-current',p===number?'page':'false')
     const n=document.createElement('small');n.textContent=p;b.append(n)
   }
 }
 function step(dir){
   const p=number+dir
   for(let i=p;i>=3&&i<=245;i+=dir)if(pages[i])return i
 }
 function read(p,heading){
   if(!pages?.[p])return
   number=p
   $('folioNo').textContent='p. '+p
   $('previousLeaf').disabled=!step(-1)
   $('nextLeaf').disabled=!step(1)
   $('leafHeading').textContent=p<5?'IX  ·  The Albatross':p>=233?'November – December 2018':p>=173&&p<=183?'The torn pages':'X  ·  The Albatross'
   leaf.innerHTML=''
   leaf.style.fontSize=scale+'px'
   let anchor
   const paragraphs=pages[p].split('\n\n')
   const date=s=>/^(?:(?:second|third|fourth) )?entry for /i.test(s||'')
   for(const [i,line] of paragraphs.entries()){
     const el=document.createElement(date(paragraphs[i+1])?'h3':'p')
     el.textContent=line
     if(date(line))el.className='entryDate'
     if(heading===line)anchor=el
     if(query.value.trim()&&normalize(line).includes(normalize(query.value.trim()))){
        el.className='foundLine';anchor??=el
     }
     leaf.append(el)
   }
   leaf.scrollTop=anchor?anchor.offsetTop-12:0
   for(const b of list.children)b.setAttribute('aria-current',Number(b.dataset.page)===p?'page':'false')
   $('bindings').open=innerWidth>730
   remember()
 }
 function turn(dir){if(pages)read(step(dir))}
 function resize(delta){
   scale=Math.min(32,Math.max(16,scale+delta));leaf.style.fontSize=scale+'px';remember()
 }
 const controls=['previousLeaf','nextLeaf','reduce','enlarge','findLeaf']
 function closed(){
   for(const id of controls)$(id).disabled=true
   $('leafHeading').textContent='Index to the Journals'
   leaf.innerHTML=''
   const heading=document.createElement('h3')
   const note=document.createElement('p')
   note.textContent='Choose the original Piranesi.pdf to read the pages. The file stays on this device. This browser can remember the binding.'
   const choose=document.createElement('input')
   choose.type='file';choose.accept='.pdf,application/pdf'
   choose.setAttribute('aria-label','Choose your copy of Piranesi')
   const result=document.createElement('p')
   result.setAttribute('role','status')
   const refs=document.createElement('ol')
   for(const el of [heading,note,choose,result,refs])leaf.append(el)
   for(const [i,[title]] of shelf.entries()){
     const option=document.createElement('option')
     option.value=String(i);option.textContent=title;select.append(option)
   }
   select.value=String(volume)
   select.onchange=()=>{
     volume=Number(select.value)
     const [title,label,links]=shelf[volume]
     heading.textContent=title
     $('binding').textContent=label
     refs.innerHTML=''
     for(const [page,ref] of links){
       const line=document.createElement('li')
       line.textContent=ref+'  ·  p. '+page;refs.append(line)
     }
     $('bindings').open=innerWidth>730
   }
   select.onchange()
   choose.onchange=async()=>{
     const file=choose.files[0]
     if(!file)return
     choose.disabled=true
     result.textContent='Opening the notebooks…'
     try{
       const key=await bindingKey(file)
       await unlock(key)
       storedKey(key).catch(()=>{})
     }catch(err){
       choose.value='';choose.disabled=false
       result.textContent=err.name==='OperationError'?'This file does not match the original PDF. Try the unedited copy.':'Could not open the binding. Check your connection and try again.'
     }
   }
 }
 async function unlock(key){
   const r=await fetch(window.assets?.['folios.bin']||'assets/folios.bin')
   if(!r.ok)throw Error('Missing binding')
   return populate(new Response(await unseal(key,await r.arrayBuffer())))
 }
 async function load(){
   const local=window.assets?.['leaves.gz']
   if(local||!window.assets?.['folios.bin']){
     const r=await fetch(local||'assets/leaves.gz')
     if(r.ok)return populate(r)
   }
   const key=await storedKey().catch(()=>null)
   if(key)try{return await unlock(key)}catch{}
   closed()
 }
 async function populate(r){
   pages=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
   for(const id of controls)$(id).disabled=false
   select.innerHTML=''
   books=contents(pages)
   try{
     const [v,p,s]=JSON.parse(localStorage.getItem(storage))
     if(books[v]&&pages[p]&&s>=16&&s<=32){volume=v;number=p;scale=s}
   }catch{}
   for(const [i,b] of books.entries()){
     const item=document.createElement('option')
     item.textContent=b.title;item.value=String(i);select.append(item)
   }
   select.value=String(volume)
   select.onchange=()=>{
     query.value='';volume=Number(select.value);catalogue()
     read(...books[volume].links[0])
   }
   query.oninput=catalogue
   $('previousLeaf').onclick=()=>turn(-1)
   $('nextLeaf').onclick=()=>turn(1)
   $('enlarge').onclick=()=>resize(2)
   $('reduce').onclick=()=>resize(-2)
   catalogue();read(number)
 }
 return {
   resize(){if(innerWidth>730)$('bindings').open=true},
   open(){
     $('bindings').open=innerWidth>730
     if(!loading)loading=load().catch(err=>{
        loading=null
        leaf.textContent='The notebook leaves could not be opened. Close the book and try again.'
        console.error(err)
     })
     return loading
   },
   key(e){
     if(e.target===query||e.target===select)return
     if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
       e.preventDefault?.();turn(e.code==='ArrowRight'?1:-1)
     }
   }
 }
}
