import {useCallback,useEffect,useRef,useState} from 'react';
import {Camera,Check,LogOut,RefreshCw} from 'lucide-react';
import {Link,useSearchParams} from 'react-router-dom';
import {adminApi,type CaptureRecord,type PhotoDraft} from '../api/client';
import {useAuth} from '../context/AuthContext';
import {CapturePhoto} from '../components/CaptureInbox';
import Button from '../components/Button';
import Input from '../components/Input';
import YeboLogo from '../components/YeboLogo';
import {prepareProductPhoto} from '../lib/productPhoto';
import {loadPhoneDraft,savePhoneDraft,clearPhoneDraft,type PhoneDraft} from '../lib/teamCaptureDraft';
import {captureStatus} from '../lib/captureStatus';
import './team-capture.css';

type Details=Pick<PhotoDraft,'name'|'barcode'|'brand'|'packLabel'|'category'>;
function Preview({file,label}:{file:File;label:string}){
 const [url,setUrl]=useState('');useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file]);
 return <img src={url} alt={label} className="h-40 w-full object-contain"/>;
}
export default function TeamCapture(){
 const {user,logout}=useAuth();
 const [draft,setDraft]=useState<PhoneDraft>(),[restored,setRestored]=useState(false),[busy,setBusy]=useState(false);
 const [rows,setRows]=useState<CaptureRecord[]>([]),[loading,setLoading]=useState(true),[total,setTotal]=useState(0);
 const [params,setParams]=useSearchParams();const parsedPage=Number(params.get('page')||1);const page=Number.isInteger(parsedPage)&&parsedPage>0?parsedPage:1;
 const setPage=(next:number)=>setParams(next===1?{}:{page:String(next)});const pageRef=useRef(page);pageRef.current=page;
 const [error,setError]=useState(''),[listError,setListError]=useState(''),[notice,setNotice]=useState('');
 const [selected,setSelected]=useState<CaptureRecord>(),[details,setDetails]=useState<Details>(),[confirmed,setConfirmed]=useState(false);
 const lock=useRef(false),frontInput=useRef<HTMLInputElement>(null),barcodeInput=useRef<HTMLInputElement>(null);
 const refresh=useCallback(async()=>{
  const result=await adminApi.getTeamCaptures(page);
  if(pageRef.current!==page)return;
  if(result.data){setRows(result.data.captures);setTotal(result.data.total);setListError('');}
  else setListError(result.error||'Your products could not load. Retry to see their status.');setLoading(false);
 },[page]);
 useEffect(()=>{let active=true;loadPhoneDraft(user!.id).then(d=>{if(active){setDraft(d);setRestored(true);}}).catch(()=>{if(active)setError('Phone storage could not open. Allow site storage and reload before taking photos.');});return()=>{active=false;};},[user]);
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),5000);return()=>clearInterval(timer);},[refresh]);
 async function work(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'This action could not finish. Try again.');}finally{lock.current=false;setBusy(false);}}
 async function photo(side:'front'|'barcode',file:File){await work(async()=>{
  const prepared=await prepareProductPhoto(file),next={...(draft||{id:crypto.randomUUID()}),[side]:prepared};
  await savePhoneDraft(user!.id,next);setDraft(next);setNotice(side==='front'?'Front saved on this phone. Now photograph the barcode.':'Both photos are saved on this phone.');
 });}
 async function upload(){await work(async()=>{
  if(!draft?.front||!draft.barcode)throw new Error('Take the front photo and the barcode photo first.');
  const result=await adminApi.uploadTeamCapture(draft.id,draft.front,draft.barcode);
  if(!result.data)throw new Error((result.error||'Upload failed.')+' Your photos remain saved on this phone.');
  await clearPhoneDraft(user!.id);setDraft(undefined);setPage(1);setNotice('Photos uploaded. We’re reading the details. You can take the next product.');if(page===1)await refresh();
 });}
 function review(c:CaptureRecord){setSelected(c);setDetails({name:c.draft?.name||'',barcode:c.barcode||c.draft?.barcode||'',brand:c.draft?.brand||'',packLabel:c.draft?.packLabel||'',category:c.draft?.category||''});setConfirmed(false);setError('');setNotice('');}
 useEffect(()=>{if(selected)document.getElementById('capture-review')?.scrollIntoView({block:'start'});},[selected]);
 const field=(key:keyof Details,label:string,required=false)=><Input label={label} value={details?.[key]||''} required={required} maxLength={key==='barcode'?14:key==='name'?200:key==='category'?100:120} inputMode={key==='barcode'?'numeric':undefined} onChange={e=>{setDetails(d=>d&&({...d,[key]:e.target.value}));setConfirmed(false);}}/>;
 return <div className="capture-app">
  <header className="capture-header"><YeboLogo suffix="Mart"/><Button variant="ghost" aria-label="Sign out" onClick={logout}><LogOut size={18}/></Button></header>
  <main className="capture-main">
   <div className="capture-heading"><div><h1>{selected?'Check product':'Add a product'}</h1></div><Link className="capture-link" to="/settings">Your account</Link></div>
   {error&&<p role="alert" className="capture-error">{error}</p>}{notice&&<p role="status" className="capture-notice">{notice}</p>}
   {!selected&&<section aria-label="Product photos" className="capture-section">
    <p className="text-body">Photograph the front, then wherever the barcode is.</p>
    <div className="capture-pair">
     {(['front','barcode'] as const).map((side,i)=><div className="capture-photo" key={side}>
      <p className="font-medium">{i+1}. {side==='front'?'Front photo':'Barcode photo'}</p>
      {draft?.[side]?<Preview file={draft[side]} label={side==='front'?'Front of product':'Package barcode'}/>:<div className="capture-empty-photo"><Camera size={32} aria-hidden="true"/><p>{side==='front'?'Show the whole product':'Keep every digit clear'}</p></div>}
      <Button className="w-full" variant="secondary" disabled={!restored||busy} onClick={()=>(side==='front'?frontInput:barcodeInput).current?.click()}>{draft?.[side]?'Retake photo':'Take photo'}</Button>
     </div>)}
    </div>
    <input ref={frontInput} aria-label="Front photo" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy||!restored} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void photo('front',f);}}/>
    <input ref={barcodeInput} aria-label="Barcode photo" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy||!restored} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void photo('barcode',f);}}/>
    <Button className="w-full" size="lg" isLoading={busy} disabled={!restored} onClick={()=>void upload()}>Read product details</Button>
    <p className="text-sm text-body">Photos stay on this phone until upload succeeds.</p>
    {draft&&<details><summary className="capture-link">Start over</summary><p className="text-sm text-body py-2">Discard these saved phone photos and start a new product?</p><Button disabled={busy} variant="secondary" onClick={()=>void work(async()=>{await clearPhoneDraft(user!.id);setDraft(undefined);setNotice('Phone photos discarded. Take a new product.');})}>Discard phone photos</Button></details>}
   </section>}
   <section id="capture-review" aria-label="Review product details">
    {selected&&details&&<form className="capture-section" onSubmit={e=>{e.preventDefault();void work(async()=>{
     if(!confirmed)throw new Error('Check the details against the package and tick the confirmation.');
     const result=await adminApi.submitTeamCapture(selected.id,details);if(!result.data)throw new Error(result.error||'Product could not be submitted.');
     setSelected(undefined);setDetails(undefined);setNotice('Product submitted for review. Its status will update below.');await refresh();
    });}}>
     <div className="flex justify-between items-center gap-3"><h2>Check the details</h2><Button variant="ghost" type="button" disabled={busy} onClick={()=>setSelected(undefined)}>Close</Button></div>
     <div className="capture-pair"><figure><figcaption className="text-sm text-body mb-2">Front photo</figcaption><CapturePhoto id={selected.id} team original/></figure><figure><figcaption className="text-sm text-body mb-2">Barcode photo</figcaption><CapturePhoto id={selected.id} team barcode/></figure></div>
     {selected.reviewNote&&<p className="capture-error">Reviewer: {selected.reviewNote}</p>}
     {selected.draft?.warnings.map((w,i)=><p key={i} className="text-sm text-brick">{w}</p>)}
     <div className="space-y-2"><h3 className="font-medium">Read from the packaging</h3><dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm"><dt className="text-body">Brand</dt><dd className="break-words">{details.brand||'Not clear in the photos'}</dd><dt className="text-body">Pack size</dt><dd className="break-words">{details.packLabel||'Not clear in the photos'}</dd><dt className="text-body">Category</dt><dd className="break-words">{details.category||'Not clear in the photos'}</dd></dl></div>
     <fieldset disabled={busy} className="space-y-4">{field('name','Product name (required)',true)}{field('barcode','Barcode digits (required)',true)}
      <details><summary className="capture-link">Correct brand, size or category</summary><div className="space-y-4 pt-4">{field('brand','Brand')}{field('packLabel','Pack size')}{field('category','Category')}</div></details>
     </fieldset>
     <label className="flex gap-3 items-start text-sm min-h-11"><input className="mt-1" type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/><span>I checked these details against the product.</span></label>
     <Button isLoading={busy} type="submit" className="w-full"><Check size={18}/>Submit product</Button>
    </form>}
   </section>
   {!selected&&<section aria-label="Your products" className="capture-section">
    <div className="flex items-center justify-between gap-3"><h2>Your products ({total})</h2><Button variant="ghost" aria-label="Refresh product statuses" onClick={()=>void refresh()}><RefreshCw size={18}/></Button></div>
    {loading?<p role="status">Loading your products…</p>:listError?<p role="alert" className="capture-error">{listError}</p>:!rows.length?<p className="text-body">Your photographed products and their progress will appear here.</p>:<ul className="capture-list">{rows.map(c=><li key={c.id}>
     <div className="min-w-0"><h3 className="font-medium break-words">{c.draft?.name||'New product'}</h3><p className="text-sm text-body">{captureStatus(c)}</p>{c.barcode&&<p className="text-sm break-all">{c.barcode}</p>}{c.error&&<p className="text-sm text-bad">{c.error}</p>}{c.reviewNote&&<p className="text-sm text-brick">{c.reviewNote}</p>}</div>
     {c.status==='READY'&&!c.submittedAt&&!c.approvedAt&&<Button variant="secondary" disabled={busy} onClick={()=>review(c)}>Check details</Button>}
     {c.status==='FAILED'&&<Button variant="secondary" disabled={busy} onClick={()=>void work(async()=>{const result=await adminApi.retryTeamCapture(c.id);if(!result.data)throw new Error(result.error||'Retry failed.');await refresh();})}>Retry reading</Button>}
    </li>)}</ul>}
    {total>20&&<div className="flex justify-between items-center gap-3"><Button variant="secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</Button><span>Page {page}</span><Button variant="secondary" disabled={page*20>=total} onClick={()=>setPage(page+1)}>Next</Button></div>}
   </section>}
  </main>
 </div>;
}
