import {test} from 'node:test'
import assert from 'node:assert/strict'
import {notebook} from '../src/notebook.js'
import {address,hall} from '../src/atlas.js'

test('a long field book saves two walking neighbours without rewriting the whole record',()=>{
 const saved=new Map(),sizes=[]
 const storage={getItem:k=>saved.get(k),setItem(k,v){saved.set(k,v);sizes.push(v.length)}}
 const original=hall(-2,-3,7)
 const pose={x:1,z:2,y:84,yaw:.71}
 const leaf={name:original.name,mark:pose,note:'My old journal.'}
 saved.set('the-house.walks.v1',JSON.stringify([[address(original),leaf]]))
 const book=notebook(storage)
 let prev=original
 for(let n=8;n<=5014;n++){
    const here=hall(-2,-3,n)
    book.visit(here,prev)
    prev=here
 }
 const last=hall(-2,-3,5014)
 book.mark(last,{...pose,y:5014*12})
 assert.ok(Math.max(...sizes)<12000)
 assert.ok(book.saved)
 const reload=notebook(storage),list=reload.entries()
 assert.equal(list.length,5008)
 assert.deepEqual(reload.sign(original),pose)
 assert.equal(reload.sign(last).y,5014*12)
 assert.equal(list[0].note,leaf.note)
 for(let i=1;i<list.length;i++)assert.deepEqual(list[i-1].links,[list[i].id])
 assert.deepEqual(list,book.entries().map(p=>JSON.parse(JSON.stringify(p))))
})
test('a full disk leaves the earlier walk readable and the new one available in memory',()=>{
 const saved=new Map()
 let full=false
 const storage={getItem:k=>saved.get(k),setItem(k,v){if(full)throw Error('full');saved.set(k,v)}}
 const book=notebook(storage)
 for(let i=0;i<64;i++)book.visit(hall(-1,-3,i))
 full=true
 book.visit(hall(-1,-3,64),hall(-1,-3,63))
 assert.equal(book.saved,false)
 assert.equal(book.entries().length,65)
 assert.equal(notebook(storage).entries().length,64)
})

import {trails} from '../src/sketchbook.js'
test('a return trace follows recorded links in either direction and stops at a missing crossing',()=>{
 const book=notebook()
 const cells=[[-1,-3,0],[-2,-3,0],[-2,-3,1],[-2,-3,2],[-2,-3,3],[-3,-3,3],[-7,-3,3]].map(v=>hall(...v))
 cells.forEach((h,i)=>book.visit(h,cells[i-1]))
 const {to}=trails(book.entries(),address(cells[5]))
 assert.deepEqual(to(address(cells[0])).legs,[{way:'east',count:1},{way:'down',count:3},{way:'east',count:1}])
 assert.deepEqual(to(address(cells[6])).steps,[])
 assert.deepEqual(to(address(cells[5])).steps,[address(cells[5])])
})

test('the personal margin stays with a visited landing and leaves the discovery and chalk intact',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 const book=notebook(storage),h=hall(-11,-6,7)
 const text='★ I heard two notes.\n<em>The second was lower.</em>'
 const id=address(h)
 assert.equal(book.write(id,text),false)
 for(let i=0;i<70;i++)book.visit(hall(-2,-3,i))
 book.mark(h,{x:4,y:84,z:3,yaw:.8})
 const keep=store.get('the-house.walks.v1'),page=book.entries().at(-1)
 assert.equal(book.write(id,text),true)
 assert.equal(store.get('the-house.walks.v1'),keep)
 const copy=notebook(storage)
 assert.deepEqual(copy.entries().at(-1),{...page,margin:text})
 copy.write(id,'')
 assert.deepEqual(notebook(storage).entries().at(-1),page)
})
