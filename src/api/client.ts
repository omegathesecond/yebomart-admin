// YeboMart Admin API Client
const API_URL = import.meta.env.VITE_API_URL || 'https://api.yebomart.com';

// Serialize list params into a query string, dropping empty values and the
// "all" sentinel so we never send `?search=&role=all` (the server treats those
// as no-filter, but omitting them keeps URLs clean and avoids edge cases).
function buildQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    if (value === 'all') continue;
    qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export interface BarcodeRecord {
  gtin: string; barcode: string; name: string; brand: string; packLabel: string; category: string;
  imageUrl: string; markets: string[]; source: string; sourceUrl: string;
}
export interface TeamProductLookup {product:BarcodeRecord|null;pending:boolean;message:string;}
export interface CaptureRecord {existingProduct?:BarcodeRecord|null;teamMemberId?:string;hasBarcodePhoto?:boolean;submittedAt?:string;approvedAt?:string;reviewNote?:string;id:string;barcode:string;status:string;draft:PhotoDraft|null;error:string|null;imageUrl:string|null;createdAt:string;}
export interface TeamAccount {id:string;name:string;email:string;isActive:boolean;createdAt:string;}
export type BarcodeInput = Omit<BarcodeRecord, 'gtin'>;
export interface PhotoDraft {
  name: string; brand: string; packLabel: string; category: string; barcode: string;
  evidence: string; warnings: string[];
}

class AdminApiClient {
  private token: string | null = null;
  private onUnauthorized: (() => void) | null = null;

  // Register a handler invoked when an *authenticated* request comes back 401
  // (expired/invalid 24h admin JWT). AuthContext wires this to logout so the
  // app tears down the stale session and redirects to /login, instead of
  // silently showing "Request failed" on every page while still appearing
  // logged in.
  setUnauthorizedHandler(handler: () => void) {
    this.onUnauthorized = handler;
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('yebomart_admin_token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('yebomart_admin_token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('yebomart_admin_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {},format:'json'|'blob'='json'): Promise<{ data?: T; error?: string }> {
    const token = this.getToken();
    const headers: HeadersInit = {
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
      // A 401 on a request that carried a token means the session expired or
      // was revoked. Clear it and notify the app so it redirects to /login —
      // otherwise the user stays "logged in" while every page errors out.
      // (Guarded on `token` so a failed login, which 401s without a token,
      // surfaces its own error message instead of being treated as expiry.)
      if (response.status === 401 && token) {
        this.clearToken();
        this.onUnauthorized?.();
        return { error: 'Session expired. Please log in again.' };
      }
      if(response.ok&&format==='blob')return {data:await response.blob() as T};
      const json = await response.json();
      if (!response.ok) return { error: json.message || 'Request failed' };
      // API wraps responses in { success, data }
      return { data: json.data };
    } catch {
      return { error: 'Network error' };
    }
  }

  lookupTeamIdentifier(identifier:string,captureId?:string,signal?:AbortSignal){return this.request<TeamProductLookup>('/api/admin/team-captures/lookup/'+encodeURIComponent(identifier)+(captureId?'?captureId='+encodeURIComponent(captureId):''),{signal});}
  getTeamCaptures(page=1){return this.request<{captures:CaptureRecord[];total:number;page:number}>('/api/admin/team-captures?page='+page);}
  uploadTeamCapture(id:string,front:File,barcode:File){const body=new FormData();body.append('front',front);body.append('barcode',barcode);return this.request<CaptureRecord>('/api/admin/team-captures/'+id,{method:'POST',body});}
  submitTeamCapture(id:string,product:Pick<PhotoDraft,'name'|'barcode'|'brand'|'packLabel'|'category'>){return this.request<CaptureRecord>('/api/admin/team-captures/'+id+'/submit',{method:'POST',body:JSON.stringify({...product,confirmed:true})});}
  retryTeamCapture(id:string){return this.request<{queued:boolean}>('/api/admin/team-captures/'+id+'/retry',{method:'POST'});}
  teamPhoto(id:string,photo:'front'|'barcode'|'cutout'){return this.request<Blob>('/api/admin/team-captures/'+id+'/image?photo='+photo,{},'blob');}
  returnCapture(id:string,note:string){return this.request<CaptureRecord>('/api/admin/captures/'+id+'/return',{method:'POST',body:JSON.stringify({note})});}
  getProductTeam(){return this.request<TeamAccount[]>('/api/admin/product-team');}
  createTeamAccount(input:{name:string;email:string;password:string}){return this.request<TeamAccount>('/api/admin/product-team',{method:'POST',body:JSON.stringify(input)});}
  setTeamActive(id:string,isActive:boolean){return this.request<TeamAccount>('/api/admin/product-team/'+id,{method:'PATCH',body:JSON.stringify({isActive})});}
  getCaptures(){return this.request<CaptureRecord[]>('/api/admin/captures');}
  capturePhoto(id:string,original=false,barcode=false){return this.request<Blob>('/api/admin/captures/'+encodeURIComponent(id)+'/image'+(barcode?'?photo=barcode':original?'?original=true':''),{},'blob');}
  approveCapture(id:string,product:BarcodeInput){return this.request<BarcodeRecord>('/api/admin/captures/'+encodeURIComponent(id)+'/approve',{method:'POST',body:JSON.stringify(product)});}
  // Auth
  async login(email: string, password: string) {
    const result = await this.request<{ accessToken: string; admin: any }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    // Validate response has required fields
    if (result.data?.accessToken && result.data?.admin) {
      return {
        data: {
          token: result.data.accessToken,
          user: result.data.admin,
        },
      };
    }
    return { error: result.error || 'Invalid login response' };
  }

  // Profile (authenticated admin's own account — Settings page)
  async getProfile() {
    return this.request<{
      id: string;
      email: string;
      name: string;
      role: string;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
    }>('/api/admin/profile');
  }

  async updateProfile(payload: { name?: string; email?: string }) {
    return this.request<{
      id: string;
      email: string;
      name: string;
      role: string;
    }>('/api/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    return this.request<null>('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Shops
  async getShops(params?: { page?: number; limit?: number; search?: string; status?: string }) {
    const query = buildQuery(params);
    return this.request<{ shops: any[]; total: number }>(`/api/admin/shops${query}`);
  }

  async getShop(id: string) {
    return this.request<any>(`/api/admin/shops/${id}`);
  }

  // Users
  async getUsers(params?: { page?: number; limit?: number; search?: string; role?: string }) {
    const query = buildQuery(params);
    return this.request<{ users: any[]; total: number }>(`/api/admin/users${query}`);
  }

  async getUserDetail(userId: string, days: number = 30) {
    return this.request<any>(`/api/admin/users/${userId}?days=${days}`);
  }

  // Shop status breakdown (formerly "subscriptions" — tiers were removed;
  // returns one entry per shop status with a count).
  async getSubscriptions() {
    return this.request<{ status: string; _count: number }[]>('/api/admin/subscriptions');
  }

  async updateShopStatus(shopId: string, status: 'active' | 'suspended') {
    return this.request<any>(`/api/admin/shops/${shopId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async deleteShop(shopId: string) {
    return this.request<void>(`/api/admin/shops/${shopId}`, {
      method: 'DELETE',
    });
  }

  // Analytics
  async getDashboard() {
    return this.request<{
      totalShops: number;
      activeShops: number;
      totalRevenue: number;
      newShopsToday: number;
      chartData: { name: string; shops: number; revenue: number }[];
      recentActivity: {
        id: string;
        type: string;
        message: string;
        shopName: string;
        timestamp: string;
      }[];
    }>('/api/admin/dashboard');
  }

  async getAnalytics(period: 'day' | 'week' | 'month') {
    return this.request<any>(`/api/admin/analytics?period=${period}`);
  }

  async getCatalogue(params: { search?: string; market?: string; page: number }) {
    return this.request<{ products: BarcodeRecord[]; total: number; page: number; limit: number }>('/api/admin/catalogue' + buildQuery(params));
  }
  async saveBarcode(product: BarcodeInput, gtin?: string) {
    return this.request<BarcodeRecord>('/api/admin/catalogue' + (gtin ? '/' + encodeURIComponent(gtin) : ''), {
      method: gtin ? 'PATCH' : 'POST', body: JSON.stringify(product),
    });
  }
  async importBarcodes(products: BarcodeInput[]) {
    return this.request<{ products: BarcodeRecord[] }>('/api/admin/catalogue/import', { method: 'POST', body: JSON.stringify({ products }) });
  }
  async readProductPhoto(file: File) {
    const body = new FormData(); body.append('file', file);
    return this.request<PhotoDraft>('/api/admin/catalogue/photo-draft', { method: 'POST', body });
  }
  async uploadCataloguePhoto(file: File) {
    const body = new FormData(); body.append('file', file);
    return this.request<{ url: string }>('/api/admin/catalogue/photo', { method: 'POST', body });
  }

  // Health
  async health() {
    return this.request<any>('/health');
  }
}

export const adminApi = new AdminApiClient();
export default adminApi;
