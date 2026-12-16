// This field book never reads or unlocks a leaf of the novel. Persist
// the personal record of each visit, including any writing in the margin.
import {address} from './atlas.js'
import {wonder} from './district.js'
const key='the-house.walks.v1',index='the-house.walks.v2',batch=64
const valid=id=>typeof id==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(id)
// The first volume is the original record. Leave it readable. For a
// long walk, bind later leaves in small, independently writable groups.
// A group's number is published only after the pages are on disk.
export function notebook(storage){
 const pages=new Map(),volumes=[],owner=new Map(),written=new Set()
 let saved=true,ready=false,published=1
 function insert(id,page,volume){
    pages.set(id,page)
    if(page.note)written.add(page.note)
    volume.push([id,page])
    owner.set(id,volumes.length-1)
 }
 function load(i){
    const group=[]
    volumes.push(group)
    const data=storage?.getItem(i?index+'.'+i:key)
    if(!i&&!data)return
    for(const pair of JSON.parse(data)){
       if(!Array.isArray(pair))continue
       const [id,p]=pair
       if(!valid(id)||typeof p?.name!=='string'||pages.has(id))continue
       for(const k of ['region','note','margin'])if(p[k]!==undefined&&typeof p[k]!=='string')delete p[k]
       if(p.links)p.links=Array.isArray(p.links)?p.links.filter(valid):[]
       insert(id,p,group)
    }
 }
 try{
    storage??=globalThis.window?.localStorage
    load(0)
    const count=Number(storage?.getItem(index))
    if(Number.isSafeInteger(count)&&count>1&&count<100000){
       for(let i=1;i<count;i++)load(i)
       published=count
    }
    saved=ready=!!storage
 }catch{saved=false}
 function save(id,also){
    if(!ready)return
    try{
       const i=owner.get(id),j=owner.get(also)
       function flush(k){
          storage.setItem(k?index+'.'+k:key,JSON.stringify(volumes[k]))
       }
       flush(i)
       if(volumes.length>published){
          storage.setItem(index,String(volumes.length))
          published=volumes.length
       }
       if(j!==undefined&&j!==i)flush(j)
    }catch{
       // Keep exploring in memory. Never write a partial index over a
       // previously readable walk when storage is unavailable or full.
       saved=ready=false
    }
 }
 function visit(h,from){
    const id=address(h),origin=from&&address(from)
    const before=pages.get(origin)
    const adjacent=before&&Math.abs(h.x-from.x)+Math.abs(h.z-from.z)+Math.abs(h.storey-from.storey)===1
    const link=adjacent&&!before.links?.includes(id)&&!pages.get(id)?.links?.includes(origin)
    if(link)before.links=[...(before.links||[]),id]
    if(pages.has(id)){
       if(link)save(origin)
       return
    }
    const crown=h.x===-2&&h.z===-3&&h.storey===7
    const feature=wonder(h)
    const note=feature?feature[4]:crown?
      'The King wears a second crown of rushes. A small white feather fell from it while I watched.':
      ({
       'Middle Halls':'Beyond the low roof I came upon two stairs. Looking across, I could see the backs of the steps I had just climbed.',
       'Upper Halls':'There are two roads home. I tried the farther stair and came back by the nearer.',
       'Cloud Halls':'A drop struck my wrist. I put out my hand and found a whole column in the white air.',
       'Remote Upper Halls':'I mistook the nests for baskets set out to dry. Then one of them lifted a wing.',
       'Lower Halls':'The tide has written its height in salt on the underside of the bridge.',
       'Submerged Halls':'From below, each flight of steps is a row of dark teeth against a moving pane of silver.',
       'Abyssal Halls':'Even here, beyond the last of the daylight, someone has taken the trouble to carve the stone.'
      })[h.region]
    const recorded=note&&written.has(note)
    if(!volumes.length||volumes.at(-1).length>=batch)volumes.push([])
    insert(id,{name:h.name,region:h.region,note:recorded?undefined:note,unique:crown||!!feature},volumes.at(-1))
    save(id,link?origin:undefined)
 }
 function write(id,text){
    const page=pages.get(id)
    if(!page||typeof text!=='string')return false
    if(text)page.margin=text
    else delete page.margin
    save(id)
    return true
 }
 function mark(h,pose){
    visit(h)
    const page=pages.get(address(h))
    if(page.mark)delete page.mark
    else page.mark=pose
    save(address(h))
 }
 return {visit,mark,write,seen:h=>pages.has(address(h)),sign:h=>pages.get(address(h))?.mark,entries:()=>[...pages].map(([id,page])=>({...page,id})),get saved(){return saved}}
}
