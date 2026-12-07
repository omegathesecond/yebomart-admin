import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {adminApi,type TeamAccount} from '../api/client';
import Button from '../components/Button';
import Input from '../components/Input';
export default function ProductTeam(){
 const [rows,setRows]=useState<TeamAccount[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 async function load(){const r=await adminApi.getProductTeam();if(!r.data)setError(r.error||'Team accounts could not load.');else setRows(r.data);setLoading(false);}
 useEffect(()=>{void load();},[]);
 return <div className="max-w-3xl space-y-6"><div><h1 className="page-title">Product team</h1><p className="text-body mt-2">These accounts photograph products and track their own submissions.</p><Link className="underline inline-flex min-h-11 items-center" to="/capture">Open phone capture</Link></div>
 {error&&<p role="alert" className="text-bad">{error}<Button variant="ghost" onClick={()=>{setError('');void load();}}>Retry</Button></p>}{notice&&<p role="status">{notice}</p>}
 <form className="border-y border-line py-5 space-y-4" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setError('');setNotice('');const result=await adminApi.createTeamAccount({name,email,password});if(!result.data)setError(result.error||'Account could not be created.');else{setName('');setEmail('');setPassword('');setNotice('Account created. Share the sign-in address and password privately with this team member.');await load();}setBusy(false);}}>
 <h2 className="font-semibold text-xl">Add a team member</h2><fieldset disabled={busy} className="space-y-4"><Input label="Name" required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/><Input label="Email" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/><Input label="Initial password (12 or more characters)" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={e=>setPassword(e.target.value)}/></fieldset><Button type="submit" isLoading={busy}>Create product-team account</Button>
 <p className="text-sm text-body">Sign-in: {window.location.origin}/capture. Team members can change their password in Your account.</p></form>
 {loading?<p>Loading team…</p>:!rows.length?<p>No product-team accounts yet. Add your first team member above.</p>:<ul className="divide-y divide-line">{rows.map(row=><li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><h2 className="font-medium">{row.name}</h2><p className="text-body break-all">{row.email}</p><p className="text-sm">{row.isActive?'Active':'Access disabled'}</p></div><Button disabled={busy} variant="secondary" onClick={async()=>{setBusy(true);setError('');const result=await adminApi.setTeamActive(row.id,!row.isActive);if(!result.data)setError(result.error||'Access could not be changed.');else await load();setBusy(false);}}>{row.isActive?'Disable access':'Enable access'}</Button></li>)}</ul>}
 </div>;
}
