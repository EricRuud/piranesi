import {compass,rubbing} from './emblems.js'
import {station,volume,western} from './reaches.js'
import {grandBay} from './grand.js'
import {address} from './atlas.js'
import {court} from './vertical.js'
import {nave} from './district.js'

// Plan and cut are projections of the same record. The cut follows a
// single east-west row. A line represents a crossing made by the walker.
export function survey(pages,id,section=false){
 const cells=new Map()
 const [cx,cz,n]=id.split(',').map(Number)
 for(const page of pages){
    const [x,z,storey]=page.id.split(',').map(Number)
    if(section?z!==cz:storey!==n)continue
    const u=x-cx,v=section?n-storey:z-cz
    if(Math.abs(u)>4||Math.abs(v)>3)continue
    cells.set(page.id,{...page,x,z,storey,u:190+40*u,v:132+34*v})
 }
 return cells
}
// Use only the lines the walker actually drew. Turning a page never
// reveals an unvisited stair or assigns a crossing to an atlas jump.
export function trails(pages,here){
 const links=new Map(pages.map(p=>[p.id,new Set()]))
 for(const p of pages)for(const b of p.links||[]){
    if(!links.has(b))continue
    const a=p.id.split(',').map(Number),v=b.split(',').map(Number)
    if(a.reduce((sum,n,i)=>sum+Math.abs(n-v[i]),0)!==1)continue
    links.get(p.id).add(b)
    links.get(b).add(p.id)
 }
 const path=new Map(),queue=[]
 if(links.has(here)){queue.push(here);path.set(here,null)}
 for(let i=0;i<queue.length;i++){
    const a=queue[i]
    for(const b of links.get(a)){
       if(path.has(b))continue
       path.set(b,a)
       queue.push(b)
    }
 }
 function to(id){
    const steps=[],legs=[]
    if(!path.has(id))return {steps,legs}
    for(let key=id;key;key=path.get(key))steps.push(key)
    steps.reverse()
    for(let i=1;i<steps.length;i++){
       const [x,z,n]=steps[i-1].split(',').map(Number),[u,v,k]=steps[i].split(',').map(Number)
       const way=k>n?'up':k<n?'down':u>x?'east':u<x?'west':v>z?'south':'north'
       if(legs.at(-1)?.way===way)legs.at(-1).count++
       else legs.push({way,count:1})
    }
    return {steps,legs}
 }
 return {links,to}
}
function sketch(cells,selected,here,section,steps){
 const order=new Map(steps.map((id,i)=>[id,i]))
 // Names and journal text go into DOM text nodes. The drawing contains
 // only geometry, integer positions and numeric indices into the register.
 let lines='',rooms='',trace=''
 for(const [i,p] of [...cells.values()].entries()){
    const {u,v}=p
    for(const id of p.links||[]){
       const to=cells.get(id)
       if(!to)continue
       if(Math.abs(order.get(id)-order.get(p.id))===1)trace+='<path d="M'+u+' '+v+'L'+to.u+' '+to.v+'"/>'
       else lines+='<path d="M'+u+' '+v+'L'+to.u+' '+to.v+'"/>'
    }
    const active=p.id===selected
    const stair=court(p.x,p.z)&&!nave(p.x,p.z)||grandBay(p)&&p.storey>=7&&p.storey<=29
    let stone=section?'M-14 9h28m-28 2h28M-13 8V0a13 10 0 0 1 26 0v8m-23 0v-9a10 8 0 0 1 20 0v9':
       'M-13 -5v-7h8m10 0h8v7m0 10v7H5m-10 0h-8V5M-11 -6v-4h5m12 0h5v4m0 12v4H6m-12 0h-5V6'
    if(stair)stone+=section?'M-9 7h4V4h4V1h4v-3h4v-3':'M-5 2a5 5 0 1 1 6 3a3 3 0 1 1 1-5'
    rooms+='<g transform="translate('+u+' '+v+')" data-place="'+i+'">'+
       '<rect x="-18" y="-16" width="36" height="32" stroke="none" fill="'+(active?'#c9905144':'transparent')+'"/>'+
       '<path stroke-width="'+(active?'1.8':'1.08')+'" d="'+stone+'"/>'+
       (p.id===here?'<circle r="3" fill="#91381d" stroke="none"/>':'')+
       (p.mark?'<path stroke="#963318" stroke-width="2" d="M6 -9l8 8m-7 0 7-8"/>':'')+
       (p.unique?'<path stroke="#963318" d="M-15 -9l5 0 -2 5 -2-8 5 6 -7 0 5-6"/>':'')+'</g>'
 }
 const rose=section?'M13 41V12l-4 9 4-2 4 2-4-9m-5 29h10m-10 3h10':
   'M13 45V20l-4 11 4-3 4 3-4-11m-3-4V8l6 8V8'
 return '<svg viewBox="0 0 380 264" role="img" aria-label="'+(section?'Vertical section':'Plan of this landing')+'"><path d="'+rose+'"/><g stroke-dasharray="2 3" stroke="#963318">'+lines+'</g><g stroke="#963318" stroke-width="2.5">'+trace+'</g>'+rooms+'</svg>'
}
export function sealFor(id){
 const [x,z,n]=id.split(',').map(Number)
 if(western(x,z)&&[x,z,n].every(Number.isSafeInteger))return compass(station(x),volume(n))
}
export function openSketchbook($,notes,h){
 const pages=notes.entries().reverse(),here=address(h)
 let section=false,id=notes.seen(h)?here:pages[0]?.id
 const list=$('register'),drawing=$('drawing')
 const rows=[],limit=36,byId=new Map(pages.map(p=>[p.id,p]))
 const {links,to}=trails(pages,here)
 const editor=$('margin'),writing=$('writing')
 let editing
 const query=$('findPage'),kind=$('kindPage'),detail=$('routeBook')
 let start=0,filtered=pages
 query.value=kind.value=''
 detail.open=false
 detail.ontoggle=()=>draw()
 function caption(text){
    $('writeLabel').textContent=text?'My note':'Write in the margin'
    $('kept').textContent=(notes.saved?(text?'Saved in this browser':'Saves in this browser'):'This session only')+' · '+text.length+' / '+editor.maxLength
 }
 // User writing goes only into the textarea and local walk record.
 // Preserve the cursor and folding state during plan and section changes.
 editor.oninput=()=>{
    const text=editor.value
    if(!notes.write(editing,text))return
    byId.get(editing).margin=text
    caption(text)
    if(kind.value==='margin'||query.value.trim())filter()
 }
 function draw(){
    const page=byId.get(id)
    writing.hidden=!page
    if(page&&editing!==id){
       editing=id
       editor.value=page.margin||''
       writing.open=!!editor.value
       caption(editor.value)
    }
    const seal=page&&sealFor(id)
    $('entrySeal').innerHTML=seal?rubbing(seal)+'<span>'+seal.label+'</span>':''
    detail.hidden=!page||id===here||!byId.has(here)
    $('cut').setAttribute('aria-pressed',String(section))
    $('planView').setAttribute('aria-pressed',String(!section))
    if(!page){
       drawing.innerHTML=''
       $('entryName').textContent='An unmarked page'
       $('entryText').textContent='Go on foot to record a walk.'
       $('neighbours').textContent=$('entryLevel').textContent=''
       return
    }
    const cells=survey(pages,id,section)
    const {steps,legs}=!detail.hidden&&detail.open?to(id):{steps:[],legs:[]}
    drawing.innerHTML=sketch(cells,id,here,section,steps)
    $('retrace').textContent=legs.length?'From here · '+legs.map(({way,count})=>
       way+(count>1?' × '+count:'')).join(' · ')+'.':'I have no continuous line of footsteps from here.'
    drawing.onclick=e=>{
       const g=e.target.closest('g[data-place]')
       if(!g)return
       id=[...cells.keys()][Number(g.dataset.place)]
       draw()
    }
    const paths=[...links.get(id)].map(k=>byId.get(k))
    $('entryName').textContent=page.name
    $('entryText').textContent=page.note||(page.mark?'I left a cross here.':'')
    const n=Number(id.split(',')[2])
    const level=n?Math.abs(n)+(Math.abs(n)===1?' flight ':' flights ')+(n>0?'above':'below'):'Middle pavement'
    $('entryLevel').textContent=level+(page.region?' · '+page.region:'')
    $('neighbours').textContent=paths.length?'Walked through to '+paths.map(p=>p.name).join(' · '):''
    for(const [btn,key] of rows)btn.setAttribute('aria-pressed',String(key===id))
 }
 function populate(){
    rows.length=0;list.innerHTML=''
    const end=Math.min(filtered.length,start+limit)
    $('newerWalks').disabled=start===0
    $('olderWalks').disabled=end===filtered.length
    $('leafRange').textContent=filtered.length?(start+1)+'–'+end+' of '+filtered.length:'No matching entries'
    list.scrollTop=0
    for(const page of filtered.slice(start,end)){
       const b=document.createElement('button')
       const n=Number(page.id.split(',')[2])
       const level=n?(n<0?' ↓ ':' ↑ ')+Math.abs(n):''
       b.textContent=(page.mark?'✕  ':'')+(page.unique?'✶  ':'')+page.name+level
       b.onclick=()=>{id=page.id;draw()}
       rows.push([b,page.id]);list.append(b)
    }
 }
 function filter(){
    const word=query.value.toLowerCase().trim()
    filtered=pages.filter(p=>(!kind.value||p[kind.value])&&
       (!word||[p.name,p.region,p.note,p.margin].some(s=>s?.toLowerCase().includes(word))||
         sealFor(p.id)?.label.toLowerCase().includes(word)))
    start=0;populate();draw()
 }
 query.oninput=kind.onchange=filter
 $('newerWalks').onclick=()=>{start=Math.max(0,start-limit);populate();draw()}
 $('olderWalks').onclick=()=>{if(start+limit<filtered.length){start+=limit;populate();draw()}}
 $('planView').onclick=()=>{section=false;draw()}
 $('cut').onclick=()=>{section=true;draw()}
 $('locate').hidden=!notes.seen(h)
 $('locate').onclick=()=>{id=here;draw()}
 $('legend').textContent=pages.length+' visited · '+pages.filter(p=>p.unique).length+' wonders · '+pages.filter(p=>p.mark).length+' chalk crosses'+(notes.saved?'':' · this session')
 populate();draw()
}
