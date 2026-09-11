import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../api/client';
import { Card, CardContent, CardHeader } from '../components/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/Table';
import Badge from '../components/Badge';
import ErrorState from '../components/ErrorState';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Store,
  Calendar,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  XCircle,
  Sparkles,
  Clock,
  AlertTriangle,
  CheckCircle,
  Info
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

interface UserDetail {
  user: {
    id: string;
    name: string;
    phone: string;
    email?: string;
    role: string;
    isActive: boolean;
    createdAt: string;
    lastLoginAt?: string;
    shop: {
      id: string;
      name: string;
      ownerName: string;
    };
  };
  stats: {
    period: { start: string; end: string };
    totalRevenue: number;
    transactionCount: number;
    averageTransaction: number;
    largestTransaction: number;
    voidCount: number;
    voidRate: number;
  };
  dailySales: Array<{
    date: string;
    transactions: number;
    revenue: number;
  }>;
  recentSales: Array<{
    id: string;
    totalAmount: number;
    status: string;
    paymentMethod: string;
    itemCount: number;
    createdAt: string;
  }>;
  insights: Array<{
    type: 'positive' | 'warning' | 'info';
    text: string;
  }>;
}

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<UserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [period, setPeriod] = useState(30);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setIsLoading(true);
      setLoadError(null);
      const { data: result, error } = await adminApi.getUserDetail(id, period);
      if (error) {
        setLoadError(error);
        setData(null);
      } else if (result) {
        setData(result);
      } else {
        setData(null);
      }
      setIsLoading(false);
    };
    fetchData();
  }, [id, period, reloadKey]);

  const formatCurrency = (amount: number) => {
    return `E${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleBadge = (role: string) => {
    switch (role.toLowerCase()) {
      case 'owner': return <Badge variant="warning">Owner</Badge>;
      case 'manager': return <Badge variant="info">Manager</Badge>;
      default: return <Badge variant="default">Cashier</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge variant="success">Completed</Badge>;
      case 'VOIDED': return <Badge variant="danger">Voided</Badge>;
      case 'PENDING': return <Badge variant="warning">Pending</Badge>;
      default: return <Badge variant="default">{status}</Badge>;
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'positive': return <CheckCircle className="w-5 h-5 text-ok" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-brick" />;
      default: return <Info className="w-5 h-5 text-body" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-ink border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardContent>
          <ErrorState message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <User className="w-16 h-16 mx-auto text-mist mb-4" />
        <h2 className="text-xl font-semibold text-ink mb-2">User not found</h2>
        <button onClick={() => navigate('/users')} className="text-brick hover:underline">
          ← Back to Users
        </button>
      </div>
    );
  }

  const { user, stats, dailySales, recentSales, insights } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/users')}
          className="p-2 hover:bg-shade rounded-sharp transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-mute" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-brand rounded-full flex items-center justify-center">
              <span className="text-xl font-bold text-ink">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
                {user.name}
                {getRoleBadge(user.role)}
                {!user.isActive && <Badge variant="danger">Inactive</Badge>}
              </h1>
              <p className="text-mute">Staff at {user.shop.name}</p>
            </div>
          </div>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(Number(e.target.value))}
          className="px-3 py-2 bg-shade border border-line-strong rounded-sharp text-ink focus:outline-none focus:ring-2 focus:ring-ink"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* User Info Card */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 text-body">
              <Phone className="w-4 h-4 text-mist" />
              <span>{user.phone}</span>
            </div>
            {user.email && (
              <div className="flex items-center gap-2 text-body">
                <Mail className="w-4 h-4 text-mist" />
                <span>{user.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-body">
              <Store className="w-4 h-4 text-mist" />
              <span>{user.shop.name}</span>
            </div>
            <div className="flex items-center gap-2 text-body">
              <Calendar className="w-4 h-4 text-mist" />
              <span>Joined {formatDate(user.createdAt)}</span>
            </div>
            {user.lastLoginAt && (
              <div className="flex items-center gap-2 text-body">
                <Clock className="w-4 h-4 text-mist" />
                <span>Last login {formatDateTime(user.lastLoginAt)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-ok/20 rounded-sharp">
                <DollarSign className="w-5 h-5 text-ok" />
              </div>
              <div>
                <p className="text-sm text-mute">Total Revenue</p>
                <p className="text-xl font-bold text-ink">{formatCurrency(stats.totalRevenue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sand/20 rounded-sharp">
                <ShoppingCart className="w-5 h-5 text-body" />
              </div>
              <div>
                <p className="text-sm text-mute">Transactions</p>
                <p className="text-xl font-bold text-ink">{stats.transactionCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-wash rounded-sharp">
                <TrendingUp className="w-5 h-5 text-brick" />
              </div>
              <div>
                <p className="text-sm text-mute">Avg Transaction</p>
                <p className="text-xl font-bold text-ink">{formatCurrency(stats.averageTransaction)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-bad/20 rounded-sharp">
                <XCircle className="w-5 h-5 text-bad" />
              </div>
              <div>
                <p className="text-sm text-mute">Void Rate</p>
                <p className="text-xl font-bold text-ink">{stats.voidRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights */}
      {insights.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brick" />
              AI Insights
            </h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.map((insight, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-shade/50 rounded-sharp">
                  {getInsightIcon(insight.type)}
                  <p className="text-body">{insight.text}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-ink">Revenue Over Time</h3>
          </CardHeader>
          <CardContent>
            {dailySales.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={dailySales}>
                  <CartesianGrid vertical={false} stroke="rgba(26,24,20,0.12)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false}
                    tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} tickFormatter={(val) => `E${val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fdfbf7', border: '1px solid rgba(26,24,20,0.28)', borderRadius: '8px' }}
                    labelStyle={{ color: '#1a1814', fontWeight: 600 }}
                    formatter={(value) => [`E${Number(value).toFixed(2)}`, 'Revenue']}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#1a1814" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-mist">
                No sales data for this period
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-ink">Daily Transactions</h3>
          </CardHeader>
          <CardContent>
            {dailySales.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={dailySales}>
                  <CartesianGrid vertical={false} stroke="rgba(26,24,20,0.12)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false}
                    tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fdfbf7', border: '1px solid rgba(26,24,20,0.28)', borderRadius: '8px' }}
                    labelStyle={{ color: '#1a1814', fontWeight: 600 }}
                    formatter={(value) => [Number(value), 'Transactions']}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Bar dataKey="transactions" fill="#1a1814" maxBarSize={24} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-mist">
                No transaction data for this period
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-ink">Recent Transactions</h3>
        </CardHeader>
        <CardContent className="p-0">
          {recentSales.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentSales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell>{formatDateTime(sale.createdAt)}</TableCell>
                    <TableCell className="font-medium">{formatCurrency(sale.totalAmount)}</TableCell>
                    <TableCell>{sale.itemCount} items</TableCell>
                    <TableCell className="capitalize">{sale.paymentMethod.toLowerCase()}</TableCell>
                    <TableCell>{getStatusBadge(sale.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center text-mist">
              No recent transactions
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
