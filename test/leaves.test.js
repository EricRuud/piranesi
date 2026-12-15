import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {contents,matches,manuscripts} from '../src/leaves.js'
const local=existsSync('assets/leaves.gz')
// A synthetic edition exercises navigation in CI without the reading copy.
const sample={}
for(let p=3;p<=245;p++)if(p<18||p>20&&p<219||p>229)sample[p]='Test '+p+'\n\nEntry for the first day'
const data=local?readFileSync('assets/leaves.gz'):gzipSync(JSON.stringify(sample))
const pages=JSON.parse(gunzipSync(data))

test('the bindings lead to text, omit section dividers and retain the torn leaves',()=>{
 const volumes=contents(pages)
 assert.equal(volumes.length,14)
 assert.equal(Object.keys(pages).length,229)
 for(const {links} of volumes){
    assert.ok(links.length)
    for(const [p] of links)assert.ok(pages[p],p)
 }
 assert.ok(volumes[9].links.length>55)
 assert.ok(volumes[9].links.every(([p,title])=>pages[p].includes(title)))
 assert.deepEqual(matches(pages,' '),[])
 if(!local)return
 assert.match(pages[173],/15 November 2012/)
 assert.match(pages[245],/Kindness infinite/)
 assert.deepEqual(matches(pages,'  gHanaian ').map(x=>x[0]),[164])
 assert.ok(matches(pages,"D'Agostino").some(([p])=>p===113))
})

test('a bookmarked page and type size survive reopening, and paging skips blank leaves',async()=>{
 const elements=new Map(),saved=new Map()
 class Element{
    constructor(){this.children=[];this.style={};this.dataset={};this.value=''}
    append(node){this.children.push(node)}
    set innerHTML(text){assert.equal(text,'');this.children=[]}
    setAttribute(k,v){this[k]=v}
 }
 global.document={getElementById:id=>{
    if(!elements.has(id))elements.set(id,new Element())
    return elements.get(id)
 },createElement:()=>new Element()}
 global.innerWidth=400
 Object.defineProperty(global,'localStorage',{configurable:true,value:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}})
 global.window={assets:{'leaves.gz':'data:application/gzip;base64,'+data.toString('base64')}}
 const el=id=>elements.get(id)
 const reader=manuscripts()
 await reader.open()
 assert.equal(el('folioNo').textContent,'p. 5')
 for(let i=0;i<13;i++)reader.key({code:'ArrowRight'})
 assert.equal(el('folioNo').textContent,'p. 21')
 el('previousLeaf').onclick()
 assert.equal(el('folioNo').textContent,'p. 17')
 el('enlarge').onclick()
 elements.clear()
 await manuscripts().open()
 assert.equal(el('folioNo').textContent,'p. 17')
 assert.equal(el('leaf').style.fontSize,'22px')
 assert.equal(el('bindings').open,false)
 el('volume').value='8';el('volume').onchange()
 assert.ok(el('previousLeaf').disabled)
 for(let i=0;i<228;i++)el('nextLeaf').onclick()
 assert.equal(el('folioNo').textContent,'p. 245')
 assert.ok(el('nextLeaf').disabled)
})

test('the public binding opens with the exact local bytes and rejects a changed PDF',async()=>{
 const {bindingKey,unseal}=await import('../src/binding.js')
 const {createCipheriv,createHash,randomBytes}=await import('node:crypto')
 const example=Buffer.from('stand-in for a PDF')
 const iv=randomBytes(12)
 const writer=createCipheriv('aes-256-gcm',createHash('sha256').update(example).digest(),iv)
 const sealed=Buffer.concat([iv,writer.update(data),writer.final(),writer.getAuthTag()])
 const key=await bindingKey(new Blob([example]))
 assert.equal(key.extractable,false)
 assert.deepEqual(Buffer.from(await unseal(key,new Uint8Array(sealed))),data)
 await assert.rejects(unseal(await bindingKey(new Blob([example,'!'])),new Uint8Array(sealed)),{name:'OperationError'})
})
