import {Camera,PackageSearch,ChevronRight,LogOut} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import YeboLogo from '../components/YeboLogo';
import Button from '../components/Button';
import './team-capture.css';
export default function TeamHome(){
 const {logout}=useAuth();
 return <div className="capture-app"><header className="capture-header"><YeboLogo suffix="Mart"/><Button variant="ghost" aria-label="Sign out" onClick={logout}><LogOut size={18}/></Button></header>
 <main className="capture-main team-home"><div className="capture-heading"><h1>Your product workspace</h1><Link className="capture-link" to="/settings">Your account</Link></div>
 <p className="text-body">Build the shared product database, one barcode or ISBN at a time.</p>
 <div className="team-options">
  <Link className="team-option" to="/capture?view=add"><Camera className="team-option-icon" aria-hidden="true"/><span><strong>Add product</strong><span>Take the front and barcode photos. Check the details we read.</span></span><ChevronRight aria-hidden="true"/></Link>
  <Link className="team-option" to="/capture?view=products"><PackageSearch className="team-option-icon" aria-hidden="true"/><span><strong>Manage products</strong><span>Find a barcode, track your submissions and make corrections.</span></span><ChevronRight aria-hidden="true"/></Link>
 </div>
 <p className="text-sm text-body">Each barcode or ISBN has one shared product record. We check for an existing record before submission.</p>
 </main></div>;
}
