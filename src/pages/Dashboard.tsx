import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/client';
import { Card, CardContent, CardHeader } from '../components/Card';
import ErrorState from '../components/ErrorState';
import {
  Store,
  DollarSign,
  TrendingUp,
  Activity,
  Clock,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

interface ChartPoint {
  name: string;
  shops: number;
  revenue: number;
}

interface RecentActivity {
  id: string;
  type: string;
  message: string;
  shopName: string;
  timestamp: string;
}

interface DashboardData {
  totalShops: number;
  activeShops: number;
  totalRevenue: number;
  newShopsToday: number;
  chartData: ChartPoint[];
  recentActivity: RecentActivity[];
}

/** Compact "x ago" relative time from an ISO timestamp. */
function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins > 1 ? 's' : ''} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      const { data: dashboardData, error: apiError } = await adminApi.getDashboard();
      if (apiError || !dashboardData) {
        // No silent fallback — surface the failure instead of fabricating totals.
        setError(apiError || 'No data returned from the server.');
        setData(null);
      } else {
        setData(dashboardData);
      }
      setIsLoading(false);
    };
    fetchData();
  }, [reloadKey]);

  const stats = data ? [
    {
      name: 'Total Shops',
      value: data.totalShops.toLocaleString(),
      icon: Store,
      color: '',
    },
    {
      name: 'Active Shops',
      value: data.activeShops.toLocaleString(),
      icon: Activity,
      color: '',
    },
    {
      name: 'Total Revenue',
      value: `E${data.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: '',
    },
    {
      name: 'New Today',
      value: data.newShopsToday.toString(),
      icon: TrendingUp,
      color: '',
    },
  ] : [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-sand rounded-sharp animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-sand rounded-sharp animate-pulse" />
          <div className="h-80 bg-sand rounded-sharp animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
          <p className="text-mute">Welcome back! Here's what's happening with YeboMart.</p>
        </div>
        <Card>
          <CardContent>
            <ErrorState
              message={error || 'No data returned from the server.'}
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
          <p className="text-mute">Welcome back! Here's what's happening with YeboMart.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.name} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-mute">{stat.name}</p>
                  <p className="text-2xl font-bold text-ink mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-sharp ${stat.color}`}>
                  <stat.icon className="w-5 h-5 text-ink" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-ink">Shop Growth</h2>
          </CardHeader>
          <CardContent>
            {data.chartData.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center text-mute text-sm">
                No shop data yet
              </div>
            ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={data.chartData}>
                <defs>
                  <linearGradient id="colorShops" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1a1814" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#1a1814" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(26,24,20,0.12)" />
                <XAxis dataKey="name" stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} />
                <YAxis stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fdfbf7',
                    border: '1px solid rgba(26,24,20,0.28)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Area
                  type="monotone"
                  dataKey="shops"
                  stroke="#1a1814"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorShops)"
                />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-ink">Revenue</h2>
          </CardHeader>
          <CardContent>
            {data.chartData.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center text-mute text-sm">
                No revenue data yet
              </div>
            ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.chartData}>
                <CartesianGrid vertical={false} stroke="rgba(26,24,20,0.12)" />
                <XAxis dataKey="name" stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} />
                <YAxis stroke="rgba(26,24,20,0.28)" tick={{ fill: '#78716c', fontSize: 11 }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fdfbf7',
                    border: '1px solid rgba(26,24,20,0.28)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="revenue" fill="#1a1814" maxBarSize={24} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Recent Activity</h2>
          <Link to="/shops" className="text-sm text-brick hover:text-brick">
            View all
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {data.recentActivity.length === 0 ? (
            <div className="p-8 text-center">
              <Activity className="w-12 h-12 text-mist mx-auto mb-4" />
              <p className="text-mute">No recent activity</p>
            </div>
          ) : (
          <div className="divide-y divide-line">
            {data.recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center gap-4 p-4 hover:bg-shade/50 transition-colors">
                <div className="p-2 rounded-sharp bg-shade">
                  {activity.type === 'signup' && <Store className="w-4 h-4 text-body" />}
                  {activity.type === 'sale' && <DollarSign className="w-4 h-4 text-brick" />}
                  {activity.type !== 'signup' && activity.type !== 'sale' && (
                    <Activity className="w-4 h-4 text-brick" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink">{activity.message}</p>
                  <p className="text-sm text-mute">{activity.shopName}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-mist">
                  <Clock className="w-3 h-3" />
                  {timeAgo(activity.timestamp)}
                </div>
              </div>
            ))}
          </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
