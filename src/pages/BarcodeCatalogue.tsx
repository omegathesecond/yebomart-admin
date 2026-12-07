import {CaptureInbox,CapturePhoto} from '../components/CaptureInbox';
import { useEffect, useRef, useState } from 'react';
import { Barcode, Camera, Download, Plus, Search, Upload } from 'lucide-react';
import { adminApi, type BarcodeInput, type BarcodeRecord, type PhotoDraft } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import { catalogueTemplate, parseCatalogueCsv } from '../lib/catalogueCsv';

const markets = { AO:'Angola', BW:'Botswana', KM:'Comoros', CD:'DR Congo', SZ:'Eswatini', LS:'Lesotho', MG:'Madagascar', MW:'Malawi', MU:'Mauritius', MZ:'Mozambique', NA:'Namibia', SC:'Seychelles', ZA:'South Africa', TZ:'Tanzania', ZM:'Zambia', ZW:'Zimbabwe' };
const emptyProduct = (): BarcodeInput => ({ barcode:'', name:'', brand:'', packLabel:'', category:'', imageUrl:'', markets:[], source:'Admin package review', sourceUrl:'' });
function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([catalogueTemplate], { type:'text/csv;charset=utf-8;' }));
  const a = document.createElement('a'); a.href = url; a.download = 'yebomart-barcode-catalogue.csv'; a.click(); URL.revokeObjectURL(url);
}

export default function BarcodeCatalogue() {
  const { user } = useAuth();
  const canWrite = ['ADMIN','SUPER_ADMIN'].includes(user?.role || '');
  const [search, setSearch] = useState(''), [market, setMarket] = useState(''), [page, setPage] = useState(1);
  const [records, setRecords] = useState<BarcodeRecord[]>([]), [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [reload, setReload] = useState(0);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [form, setForm] = useState<BarcodeInput | null>(null), [gtin, setGtin] = useState<string>();
  const [reviewed, setReviewed] = useState(false), [draft, setDraft] = useState<PhotoDraft>();
  const [photo, setPhoto] = useState<File>(), [importRows, setImportRows] = useState<BarcodeInput[]>();
  const [captureId,setCaptureId]=useState<string>();
  const [captureHasBarcode,setCaptureHasBarcode]=useState(false);
  const locked = useRef(false);
  useEffect(() => {
    let current = true;
    setLoading(true); setError('');
    const timer = window.setTimeout(async () => {
      const result = await adminApi.getCatalogue({ search, market, page });
      if (!current) return;
      if (!result.data) { setError(result.error || 'The catalogue could not load.'); setRecords([]); }
      else { setRecords(result.data.products); setTotal(result.data.total); }
      setLoading(false);
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [search, market, page, reload]);
  const start = (record?: BarcodeRecord) => {
    setForm(record ? { barcode:record.barcode, name:record.name, brand:record.brand, packLabel:record.packLabel, category:record.category, imageUrl:record.imageUrl, markets:record.markets, source:record.source, sourceUrl:record.sourceUrl } : emptyProduct());
    setCaptureId(undefined);setCaptureHasBarcode(false);setGtin(record?.gtin); setDraft(undefined); setPhoto(undefined); setImportRows(undefined); setReviewed(false); setError(''); setNotice('');
  };
  async function work(fn: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError(''); setNotice('');
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'The operation failed. Please try again.'); }
    finally { locked.current = false; setBusy(false); }
  }
  async function readPhoto(file: File) {
    await work(async () => {
      setDraft(undefined); setPhoto(undefined);
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)
        throw new Error('Choose a JPG, PNG or WebP photo smaller than 5 MB.');
      const result = await adminApi.readProductPhoto(file);
      if (!result.data) throw new Error(result.error || 'Yebo AI could not read this product.');
      setDraft(result.data); setPhoto(file); setReviewed(false);
    });
  }
  const field = (key: Exclude<keyof BarcodeInput,'markets'>, label: string, required = false) => <Input key={key} label={label} value={form?.[key] || ''} required={required} maxLength={key === 'imageUrl' || key === 'sourceUrl' ? 1500 : 200} disabled={busy || (key === 'barcode' && !!gtin)} onKeyDown={e => { if (e.key === 'Enter' || (key === 'barcode' && e.key === 'Tab')) { if (e.key === 'Enter') e.preventDefault(); } }} onChange={e => { setForm(f => f && ({ ...f, [key]:e.target.value })); setReviewed(false); }} />;
  return <div className="space-y-6 max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2">Product identity</p><h1 className="page-title flex items-center gap-3"><Barcode className="w-7 h-7" />Barcode catalogue</h1><p className="text-mute mt-2 max-w-2xl">One reviewed product record helps every shop start faster. Prices, stock and suppliers stay inside each shop.</p></div>
      {canWrite && <Button onClick={() => start()} disabled={busy}><Plus className="w-4 h-4" />Add barcode product</Button>}
    </div>
    {error && <div role="alert" className="border border-bad/30 bg-bad/5 p-4 text-bad">{error}<button className="underline ml-3" onClick={() => setReload(v => v + 1)}>Retry catalogue</button></div>}
    {notice && <p role="status" className="border border-line bg-sand p-4">{notice}</p>}
    {!form&&<CaptureInbox reload={reload} canWrite={canWrite} onReview={capture=>{start();setCaptureId(capture.id);setCaptureHasBarcode(!!capture.hasBarcodePhoto);setForm({...emptyProduct(),barcode:capture.barcode,name:capture.draft?.name||'',brand:capture.draft?.brand||'',packLabel:capture.draft?.packLabel||'',category:capture.draft?.category||'',source:capture.teamMemberId?'YeboMart team package review':'Reviewed shop package capture'});}}/>}
    {form && <Card><CardContent><form className="space-y-5" onInvalidCapture={e => (e.target as HTMLElement).closest('details')?.setAttribute('open', '')} onSubmit={e => { e.preventDefault(); if (!reviewed) return; void work(async () => {
      let imageUrl = form.imageUrl;
      if (photo) { const upload = await adminApi.uploadCataloguePhoto(photo); if (!upload.data) throw new Error(upload.error || 'The photo could not be saved.'); imageUrl = upload.data.url; setForm(f => f && ({ ...f, imageUrl })); setPhoto(undefined); }
      const result = captureId?await adminApi.approveCapture(captureId,{...form,imageUrl:''}):await adminApi.saveBarcode({ ...form, imageUrl }, gtin);
      if (!result.data) throw new Error(result.error || 'The catalogue entry could not be saved.');
      setForm(null); setDraft(undefined); setNotice('Catalogue product saved. Shops can now find it by scanning this barcode.'); setReload(v => v + 1);
    }); }}>
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{gtin ? 'Edit catalogue product' : 'Add a barcode product'}</h2><Button type="button" variant="ghost" disabled={busy} onClick={() => setForm(null)}>Close</Button></div>
      {captureId&&<div className="grid grid-cols-2 gap-3 border border-line p-3"><div><p className="text-xs text-mute">Front photo</p><CapturePhoto id={captureId} original/></div>{captureHasBarcode&&<div><p className="text-xs text-mute">Barcode photo</p><CapturePhoto id={captureId} barcode/></div>}<div><p className="text-xs text-mute">Cleaned photo for publication</p><CapturePhoto id={captureId}/></div></div>}
      <p className="text-sm text-mute">Scan the barcode and enter the name, or start with a package photo.</p>
      <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-4">{field('barcode','Barcode — scan or type',true)}{field('name','Product name and variant',true)}</fieldset>
      <label className="btn btn-secondary inline-flex cursor-pointer"><Camera className="w-4 h-4" />{busy ? 'Working…' : 'Read package photo with Yebo AI'}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" aria-label="Read package photo" disabled={busy} onChange={e => { const f=e.target.files?.[0]; e.target.value=''; if (f) void readPhoto(f); }} /></label>
      {draft && <div className="p-4 border border-line bg-sand space-y-3"><h3 className="font-semibold">Review the photo draft</h3><p>{draft.name || 'Name not legible'} · {draft.brand || 'Brand unknown'} · {draft.packLabel || 'Pack size unknown'}</p><p className="font-mono text-sm">Barcode: {draft.barcode || 'Not legible — scan the package'}</p><p className="text-sm text-mute">{draft.evidence}</p>{draft.warnings.map((w,i)=><p className="text-brick text-sm" key={i}>{w}</p>)}<Button type="button" variant="secondary" disabled={busy} onClick={() => {
        if (form.barcode && draft.barcode && form.barcode.padStart(14,'0') !== draft.barcode.padStart(14,'0')) { setError('The photo barcode differs from this entry. Check the package; the barcode was kept.'); return; }
        setForm(f => f && ({ ...f, name:draft.name || f.name, brand:draft.brand || f.brand, packLabel:draft.packLabel || f.packLabel, barcode:f.barcode || draft.barcode, category:draft.category || f.category })); setDraft(undefined); setReviewed(false);
      }}>Use draft and photo</Button><Button type="button" variant="ghost" disabled={busy} onClick={() => { setDraft(undefined); setPhoto(undefined); }}>Discard draft and photo</Button></div>}
      <details className="border-t border-line pt-3"><summary className="text-sm font-medium text-mute cursor-pointer py-2">More details (optional)</summary><div className="space-y-5 pt-4">
        <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-4">{field('brand','Brand')}{field('packLabel','Pack size on label')}{field('category','Category')}{field('source','Source / supplier',true)}{field('sourceUrl','Source link (HTTPS, optional)')}{field('imageUrl','Product image link (HTTPS, optional)')}</fieldset>
      <fieldset disabled={busy}><legend className="text-sm font-medium mb-2">Known SADC markets (optional)</legend><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{Object.entries(markets).map(([code,name]) => <label className="flex gap-2 items-center text-sm" key={code}><input type="checkbox" checked={form.markets.includes(code)} onChange={e => { setForm(f => f && ({ ...f, markets:e.target.checked ? [...f.markets,code] : f.markets.filter(c => c!==code) })); setReviewed(false); }} />{name}</label>)}</div></fieldset>      </div></details>
      <label className="flex gap-3 items-start text-sm"><input type="checkbox" disabled={busy || !!draft} checked={reviewed} onChange={e => setReviewed(e.target.checked)} className="mt-1" />I checked this product against its package or source and can share these details and photo in the catalogue.</label>
      <Button type="submit" isLoading={busy} disabled={!reviewed || !!draft}>Save reviewed product</Button>
    </form></CardContent></Card>}
    {canWrite && !form && <details className="border border-line bg-cream"><summary className="cursor-pointer p-4 font-medium">Import a supplier list</summary><div className="px-4 pb-4"><div className="flex flex-wrap gap-4 items-center justify-between"><div><h2 className="font-semibold">Build the catalogue from supplier lists</h2><p className="text-sm text-mute mt-1">CSV, up to 500 products. Keep barcode cells as text. Use | between country codes. Imports add new records; existing barcodes need a separate edit.</p></div><Button variant="secondary" onClick={downloadTemplate}><Download className="w-4 h-4" />CSV template</Button></div>
      <label className="btn btn-secondary inline-flex cursor-pointer mt-4"><Upload className="w-4 h-4" />Choose supplier CSV<input type="file" accept=".csv,text/csv" aria-label="Supplier CSV" className="sr-only" disabled={busy} onChange={e => { const f=e.target.files?.[0]; e.target.value=''; if(f) void work(async()=> { if(f.size>2*1024*1024) throw new Error('Choose a CSV smaller than 2 MB.'); setImportRows(undefined); setReviewed(false); setImportRows(parseCatalogueCsv(await f.text())); }); }} /></label>
      {importRows && <div className="space-y-3 mt-4"><h3 className="font-semibold">Review {importRows.length} products</h3><div className="max-h-72 overflow-auto border border-line"><table className="w-full text-sm"><thead><tr><th className="text-left p-2">Barcode</th><th className="text-left p-2">Product</th><th className="text-left p-2">Source</th></tr></thead><tbody>{importRows.map(p=><tr key={p.barcode} className="border-t border-line"><td className="p-2 font-mono">{p.barcode}</td><td className="p-2">{p.name} {p.packLabel}</td><td className="p-2">{p.source}</td></tr>)}</tbody></table></div><label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={reviewed} disabled={busy} onChange={e=>setReviewed(e.target.checked)} />I checked these records and have permission to share the data and images in YeboMart’s catalogue.</label><div className="flex gap-3"><Button disabled={!reviewed} isLoading={busy} onClick={()=>void work(async()=> { const result=await adminApi.importBarcodes(importRows); if(!result.data) throw new Error(result.error || 'Import failed.'); setNotice(`${result.data.products.length} catalogue products imported.`); setImportRows(undefined); setReviewed(false); setReload(v=>v+1); })}>Import reviewed products</Button><Button variant="ghost" disabled={busy} onClick={()=>setImportRows(undefined)}>Cancel import</Button></div></div>}
    </div></details>}
    <div className="flex flex-wrap items-center gap-3"><div className="relative flex-1 min-w-52"><Search className="absolute left-3 top-3 w-4 h-4 text-mute" /><Input aria-label="Search catalogue" placeholder="Search barcode, name or brand" className="pl-9" value={search} onChange={e=>{ setSearch(e.target.value); setPage(1); }} onKeyDown={e=>{if(e.key==='Enter') e.preventDefault();}} /></div><select className="input" aria-label="Filter by market" value={market} onChange={e=>{setMarket(e.target.value);setPage(1);}}><option value="">All markets</option>{Object.entries(markets).map(([code,name])=><option value={code} key={code}>{name}</option>)}</select></div>
    <Card><CardContent><div className="flex justify-between items-center mb-4"><h2 className="font-semibold">{loading ? 'Loading catalogue…' : `${total} shared products`}</h2><p className="text-xs text-mute">Admin reviewed · No shop stock or prices</p></div>
      {!loading && !error && !records.length && <p className="text-mute py-8">{search || market ? 'No matching products. Try another search or market.' : 'The catalogue is ready for your first barcode. Add a product or import a supplier list.'}</p>}
      <div className="divide-y divide-line">{!loading && records.map(record=><div key={record.gtin} className="py-4 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="font-medium break-words">{record.name}</h3><p className="text-sm text-mute">{[record.brand,record.packLabel,record.category].filter(Boolean).join(' · ')}</p><p className="font-mono text-sm mt-1">{record.barcode}</p><p className="text-xs text-mute mt-1">{record.source} · {record.markets.length ? record.markets.map(m=>markets[m as keyof typeof markets] || m).join(', ') : 'Market not specified'}</p></div>{canWrite && <Button variant="secondary" size="sm" disabled={busy} onClick={()=>start(record)}>Review / edit</Button>}</div>)}</div>
      <div className="flex items-center justify-between mt-4"><Button variant="secondary" disabled={page===1 || loading} onClick={()=>setPage(p=>p-1)}>Previous</Button><span className="text-sm text-mute">Page {page}</span><Button variant="secondary" disabled={loading || page*30>=total} onClick={()=>setPage(p=>p+1)}>Next</Button></div>
    </CardContent></Card>
  </div>;
}
