import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {plates} from '../src/plates.js'
import {folio} from '../src/folio.js'
import {atlas} from '../src/atlas.js'
import {views} from '../tools/survey/views.mjs'

test('the render tools share every playable picture pose, clock and season',()=>{
 for(const [name,[,pose]] of Object.entries(plates))assert.deepEqual(views[name],pose,name)
})

for(const [page,series] of [['index',plates],['ink',folio]])
test(page+' gallery opens each picture and links back to its playable camera',async()=>{
 const gallery=await readFile('views/'+page+'.html','utf8')
 const script=gallery.split('<script>')[1].split('</script>')[0]
 const keys=Object.keys(series)
 const images=[]
 for(const k of keys){
   const bytes=await readFile('views/'+k+'.jpg')
   assert.ok(bytes.length<1048576,k+' exceeds the preview size')
   assert.equal(bytes.readUInt16BE(0),0xffd8)
   images.push(k+'.jpg')
 }
 for(const protocol of ['file:','http:']){
   const location={hash:'',protocol}
   const events={}
   class Element{
     children=[]
     append(el){this.children.push(el)}
     scrollIntoView(){}
     setAttribute(){}
     removeAttribute(){}
   }
   const elements=Object.fromEntries([...gallery.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]))
   const document={createElement:()=>new Element(),getElementById:id=>elements[id]}
   runInNewContext(script,{window:{addEventListener:(k,fn)=>events[k]=fn},document,location,Image:Element})
   assert.equal(elements.strip.children.length,keys.length)
   for(const [i,item] of elements.strip.children.entries()){
     const k=keys[i],[caption,[room]]=series[k]
     location.hash=item.href
     events.hashchange()
     assert.equal(elements.image.src,images[i])
     assert.equal(elements.location.textContent,atlas[room].name)
     assert.equal(elements.title.textContent,caption)
     assert.equal(elements.enter.href,(protocol==='file:'?'../The%20House.html':'../index.html')+'#'+k)
   }
   elements.next.onclick()
   assert.equal(location.hash,keys[0])
 }
})
