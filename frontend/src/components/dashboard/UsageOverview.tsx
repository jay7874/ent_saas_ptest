import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import { TrendingUp, Zap, Clock, AlertTriangle, Building2 } from 'lucide-react';
import { format } from 'date-fns';

interface DailyUsage {
  date: string;
  count: number;
}

interface Stats {
  currentUsage: number;
  monthlyQuota: number;
  quotaResetAt: string;
  dailyUsage: DailyUsage[];
}

interface Org {
  name: string;
  api_key: string;
}

export default function UsageOverview({ orgId }: { orgId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState(false);

  const fetchData = () => {
    return Promise.all([
      api.get(`/orgs/${orgId}/usage`),
      api.get(`/orgs/${orgId}`),
    ]).then(([usageRes, orgRes]) => {
      setStats(usageRes.data.data);
      setOrg(orgRes.data.data.org);
    });
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, [orgId]);

  const simulateUsage = async () => {
    if (!org?.api_key) return;
    setTracking(true);
    try {
      await api.post('/usage/track', { apiKey: org.api_key });
      await fetchData();
    } catch (err) {
      console.error('Failed to track usage', err);
    } finally {
      setTracking(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  const pct = stats ? Math.round((stats.currentUsage / stats.monthlyQuota) * 100) : 0;
  const isWarning = pct >= 80;
  const isDanger = pct >= 100;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Dashboard Overview</h2>
          <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-500" />
            {org?.name}
          </p>
        </div>
        <button
          onClick={simulateUsage}
          disabled={tracking || isDanger}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-blue-200 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
        >
          <Zap className={`w-4 h-4 ${tracking ? 'animate-pulse' : ''}`} />
          {tracking ? 'Processing...' : 'Simulate API Call'}
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
              <Zap className={`w-5 h-5 ${isDanger ? 'text-red-500' : isWarning ? 'text-yellow-500' : 'text-blue-500'}`} />
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full uppercase tracking-wider">Usage</span>
          </div>
          <p className="text-4xl font-black text-gray-900 tabular-nums">{stats?.currentUsage?.toLocaleString()}</p>
          <p className="text-sm font-medium text-gray-400 mt-1 italic">Current active requests</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-50 rounded-lg group-hover:bg-green-100 transition-colors">
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full uppercase tracking-wider">Efficiency</span>
          </div>
          <div className="flex items-baseline gap-1">
            <p className={`text-4xl font-black tabular-nums ${isDanger ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-gray-900'}`}>{pct}%</p>
            <span className="text-sm font-bold text-gray-400">capacity</span>
          </div>
          <p className="text-sm font-medium text-gray-400 mt-1 italic">Monthly quota utilized</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-50 rounded-lg group-hover:bg-purple-100 transition-colors">
              <Clock className="w-5 h-5 text-purple-500" />
            </div>
            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-full uppercase tracking-wider">Billing</span>
          </div>
          <p className="text-2xl font-black text-gray-900 leading-tight">
            {stats?.quotaResetAt ? format(new Date(stats.quotaResetAt), 'MMM d, yyyy') : '—'}
          </p>
          <p className="text-sm font-medium text-gray-400 mt-1 italic text-purple-600">Cycle refresh date</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center">
              <Zap className="w-5 h-5 text-gray-400" />
            </div>
            <div>
              <p className="font-bold text-gray-900">Resource Consumption</p>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-tighter">Real-time monitoring</p>
            </div>
          </div>
          {isWarning && (
            <div className={`flex items-center gap-2 text-xs font-black px-4 py-1.5 rounded-full border-2 ${isDanger ? 'bg-red-50 text-red-600 border-red-100' : 'bg-yellow-50 text-yellow-600 border-yellow-100'}`}>
              <AlertTriangle className="w-4 h-4" />
              {isDanger ? 'QUOTA EXCEEDED' : 'NEAR CAPACITY'}
            </div>
          )}
        </div>
        <div className="w-full bg-gray-100 rounded-2xl h-6 p-1 overflow-hidden shadow-inner">
          <div
            className={`h-full rounded-xl transition-all duration-1000 ease-out shadow-sm relative overflow-hidden ${
              isDanger ? 'bg-gradient-to-r from-red-500 to-orange-500' : 
              isWarning ? 'bg-gradient-to-r from-yellow-400 to-orange-400' : 
              'bg-gradient-to-r from-blue-500 to-indigo-500'
            }`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-pulse" />
          </div>
        </div>
        <div className="flex justify-between text-sm font-bold mt-4 px-1">
          <span className="text-blue-600 flex items-center gap-1.5">
            <span className="w-2 h-2 bg-blue-600 rounded-full animate-ping" />
            {stats?.currentUsage?.toLocaleString()} <span className="text-gray-400 font-medium">processed</span>
          </span>
          <span className="text-gray-400">
            {stats ? Math.max(0, stats.monthlyQuota - stats.currentUsage).toLocaleString() : 0} <span className="font-medium">available tokens</span>
          </span>
        </div>
      </div>

      {/* Daily usage chart */}
      {stats?.dailyUsage && stats.dailyUsage.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Usage Analytics</h3>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-tighter">Last 30 days activity</p>
              </div>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.dailyUsage} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="8 8" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                  tickFormatter={(val) => format(new Date(val), 'MMM d')}
                  dy={10}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                    padding: '12px'
                  }}
                  itemStyle={{ fontWeight: 800, color: '#1e40af' }}
                  labelStyle={{ fontWeight: 600, color: '#64748b', marginBottom: '4px' }}
                  labelFormatter={(val) => format(new Date(val), 'MMMM d, yyyy')}
                />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#3b82f6" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorCount)"
                  animationDuration={2000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
