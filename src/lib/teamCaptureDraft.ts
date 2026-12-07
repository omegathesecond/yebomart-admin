export interface PhoneDraft {id:string;front?:File;barcode?:File;}
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const request=indexedDB.open('yebomart-product-team',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
});}
async function transaction<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await database();try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction('drafts',mode),request=action(tx.objectStore('drafts'));
  tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Phone storage could not save the photos.'));
 });}finally{db.close();}
}
export const loadPhoneDraft=(actor:string)=>transaction<PhoneDraft|undefined>('readonly',s=>s.get(actor));
export const savePhoneDraft=(actor:string,draft:PhoneDraft)=>transaction('readwrite',s=>s.put(draft,actor));
export const clearPhoneDraft=(actor:string)=>transaction('readwrite',s=>s.delete(actor));
