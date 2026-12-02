import {useEffect,useState} from 'react';
import {adminApi,type CaptureRecord} from '../api/client';
import Button from './Button';
export function CapturePhoto({id,original=false}:{id:string;original?:boolean}){
 const [url,setUrl]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let active=true,u='';void adminApi.capturePhoto(id,original).then(result=>{if(!active)return;if(!result.data){setError(result.error||'Photo could not load.');return;}u=URL.createObjectURL(result.data);setUrl(u);});return()=>{active=false;if(u)URL.revokeObjectURL(u);};},[id,original]);
 return url?<img src={url} alt={original?'Original product photo':'Cleaned product photo'} className="w-full h-44 object-contain"/>:<p className="text-sm text-mute p-4">{error||'Loading photo…'}</p>;
}
export function CaptureInbox({reload,canWrite,onReview}:{reload:number;canWrite:boolean;onReview:(capture:CaptureRecord)=>void}){
 const [rows,setRows]=useState<CaptureRecord[]>([]),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;void adminApi.getCaptures().then(result=>{if(!active)return;if(!result.data)setError(result.error||'Captures could not load.');else{setRows(result.data);setError('');}});return()=>{active=false;};},[reload,attempt]);
 return <details className="border border-line bg-cream" open={rows.length>0}><summary className="cursor-pointer font-medium p-4">Photo captures awaiting review · {rows.length}</summary><div className="p-4 pt-0 space-y-3">{error&&<p role="alert" className="text-bad">{error}<button className="underline ml-3" onClick={()=>setAttempt(n=>n+1)}>Retry</button></p>}{!rows.length&&!error&&<p className="text-sm text-mute">Photos contributed from shop devices appear here after a barcode is paired.</p>}<div className="grid sm:grid-cols-3 gap-3">{rows.map(row=><div className="border border-line p-3 space-y-2" key={row.id}>{row.imageUrl?<CapturePhoto id={row.id}/>:<p className="text-sm text-mute py-6">Photo processing: {row.status.toLowerCase()}</p>}<h3 className="font-medium">{row.draft?.name||'Enter name during review'}</h3><p className="font-mono text-sm">{row.barcode}</p>{row.error&&<p className="text-xs text-bad">{row.error}</p>}{canWrite&&<Button variant="secondary" disabled={!row.imageUrl} onClick={()=>onReview(row)}>Review product</Button>}</div>)}</div></div></details>;
}
