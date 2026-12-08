import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Shops from './pages/Shops';
import ShopDetail from './pages/ShopDetail';
import Users from './pages/Users';
import UserDetail from './pages/UserDetail';
import Subscriptions from './pages/Subscriptions';
import Settings from './pages/Settings';
import BarcodeCatalogue from './pages/BarcodeCatalogue';

import TeamCapture from './pages/TeamCapture';
import TeamHome from './pages/TeamHome';
import ProductTeam from './pages/ProductTeam';
function Workspace(){
 const {user}=useAuth();
 if(user?.role==='CATALOGUE_COLLECTOR')return <Routes><Route path="/team" element={<TeamHome/>}/><Route path="/capture" element={<TeamCapture/>}/><Route path="/settings" element={<div className="max-w-2xl mx-auto p-4"><Settings/><a className="underline inline-flex min-h-11 items-center" href="/team">Product workspace</a></div>}/><Route path="*" element={<Navigate to="/team" replace/>}/></Routes>;
 return <Routes><Route path="/team" element={<TeamHome/>}/><Route path="/capture" element={<TeamCapture/>}/><Route path="/*" element={<Layout><Routes>
  <Route path="/" element={<Dashboard/>}/><Route path="/shops" element={<Shops/>}/><Route path="/shops/:id" element={<ShopDetail/>}/>
  <Route path="/users" element={<Users/>}/><Route path="/users/:id" element={<UserDetail/>}/><Route path="/subscriptions" element={<Subscriptions/>}/>
  <Route path="/catalogue" element={<BarcodeCatalogue/>}/><Route path="/settings" element={<Settings/>}/>
  <Route path="/product-team" element={user?.role==='SUPER_ADMIN'?<ProductTeam/>:<Navigate to="/" replace/>}/><Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></Layout>}/></Routes>;
}
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Workspace />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
