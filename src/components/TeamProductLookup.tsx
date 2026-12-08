import {useEffect,useState} from 'react';
import {adminApi,type TeamProductLookup,type BarcodeRecord} from '../api/client';
export function useTeamProductLookup(identifier:string,captureId?:string){
 const [result,setResult]=useState<TeamProductLookup>(),[error,setError]=useState(''),[checking,setChecking]=useState(false);
 useEffect(()=>{let active=true;const controller=new AbortController();setResult(undefined);setError('');
  if(identifier.trim().length<8){setChecking(false);return;}
  setChecking(true);const timer=window.setTimeout(async()=>{
   const response=await adminApi.lookupTeamIdentifier(identifier,captureId,controller.signal);
   if(!active)return;if(response.data)setResult(response.data);else setError(response.error||'The shared database could not be checked. Retry before submitting.');setChecking(false);
  },350);return()=>{active=false;clearTimeout(timer);controller.abort();};
 },[identifier,captureId]);return {result,error,checking};
}
export function KnownProduct({product}:{product:BarcodeRecord}){
 return <div className="known-product"><h3 className="font-semibold">Already in the database</h3><p className="font-medium">{product.name}</p><dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm"><dt>Barcode / ISBN</dt><dd className="break-all">{product.barcode}</dd><dt>Brand</dt><dd>{product.brand||'Not recorded'}</dd><dt>Pack size</dt><dd>{product.packLabel||'Not recorded'}</dd><dt>Category</dt><dd>{product.category||'Not recorded'}</dd></dl><p className="text-sm text-body">Use this shared record. Another product will not be created for the same barcode or ISBN.</p></div>;
}
