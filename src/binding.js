// Only the user-selected file can open this printing. The PDF, its digest
// and the text stay in this tab. Keep only a non-exportable key on device.
export async function bindingKey(file){
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['decrypt'])
}
export async function unseal(key,bytes){
 const iv=bytes.slice(0,12)
 return crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes.slice(12))
}
export function storedKey(key){
 return new Promise((resolve,reject)=>{
    const open=indexedDB.open('house.bindings',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('keys')
    open.onerror=()=>reject(open.error)
    open.onblocked=()=>resolve(null)
    open.onsuccess=()=>{
       const db=open.result
       const tx=db.transaction('keys',key?'readwrite':'readonly')
       tx.onabort=()=>reject(tx.error)
       const keys=tx.objectStore('keys')
       const item=key?keys.put(key,'printing'):keys.get('printing')
       tx.oncomplete=()=>resolve(item.result)
       db.close()
    }
 })
}
