
'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
  LayoutDashboard, Users, Activity, TrendingUp, ShieldCheck, PhoneCall, Calendar, LogOut, ArrowUpRight, Trash2
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const router = useRouter();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState('Kunal');
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('solar_session');
    localStorage.removeItem('solar_username');
    router.push('/login');
  };

  // AUTH PROTECTION
  useEffect(() => {
    const session = localStorage.getItem('solar_session');
    const storedUser = localStorage.getItem('solar_username');
    if (!session) {
      router.push('/login');
    }
    if (storedUser) setUser(storedUser);
  }, [router]);
  const [stats, setStats] = useState({
    avgScore: 0,
    totalCalls: 0,
    compliance: 100,
    revenue: 0,
    trendPercent: 0
  });
  const [chartData, setChartData] = useState([]);

  const fetchReports = () => {
    setLoading(true);
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => {
        setReports(data.reports || []);

        setStats({
          avgScore: data.team_score || 0,
          totalCalls: data.total_calls || 0,
          compliance: data.compliance_rate || 100,
          revenue: Math.round((data.revenue_protected || 0) / 1000), // Convert to K
          trendPercent: data.trend_percent || 0
        });

        // Use real chart data from API
        if (data.chart_data && data.chart_data.length > 0) {
          setChartData(data.chart_data);
        } else {
          // Fallback if no data
          setChartData([
            { name: 'Mon', score: 0 },
            { name: 'Tue', score: 0 },
            { name: 'Wed', score: 0 },
            { name: 'Thu', score: 0 },
            { name: 'Fri', score: 0 },
            { name: 'Sat', score: 0 },
            { name: 'Sun', score: 0 },
          ]);
        }

        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch reports", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDelete = async (filename) => {
    if (!confirm(`Are you sure you want to delete this report and its audio file?`)) {
      return;
    }

    try {
      const res = await fetch('/api/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename })
      });

      if (res.ok) {
        fetchReports(); // Refresh the list
      } else {
        alert('Failed to delete. Check console.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Delete failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-12 selection:bg-indigo-100 selection:text-indigo-700">
      {/* UPGRADE 1: Glass Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 pl-12 lg:pl-0">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <Activity className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">SolarFlow AI</h1>
              <p className="text-xs text-slate-500 font-medium">Command Center</p>
            </div>
          </div>
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 border-2 border-white ring-2 ring-slate-50 flex items-center justify-center text-sm font-bold text-indigo-700 shadow-sm hover:ring-indigo-100 transition-all active:scale-95"
              title={`${user}'s Profile`}
            >
              {user.charAt(0).toUpperCase()}
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1 overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                <div className="px-4 py-3 border-b border-slate-50">
                  <p className="text-sm font-bold text-slate-900">{user}</p>
                  <p className="text-xs text-slate-500 font-medium">Sales Director</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 font-medium flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 lg:pt-10 space-y-6 lg:space-y-10">

        {/* UPGRADE 2: Stripe-Style Pulse Row -> CERAMIC CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Team AI Score"
            value={stats.avgScore}
            trend={stats.trendPercent > 0 ? `+${stats.trendPercent}%` : stats.trendPercent < 0 ? `${stats.trendPercent}%` : '—'}
            icon={<Activity className="w-6 h-6 text-indigo-600" />}
            color="indigo"
          />
          <StatCard
            title="Compliance Rate"
            value={`${stats.compliance}%`}
            trend={stats.compliance >= 95 ? '✓ Good' : stats.compliance >= 80 ? 'Fair' : 'Needs Work'}
            icon={<ShieldCheck className="w-6 h-6 text-emerald-600" />}
            color="emerald"
          />
          <StatCard
            title="Revenue Protected"
            value={`$${stats.revenue}k`}
            trend={`${reports.filter(r => r.outcome === 'Booked').length} deals`}
            icon={<TrendingUp className="w-6 h-6 text-blue-600" />}
            color="blue"
          />
          <StatCard
            title="Calls Analyzed"
            value={stats.totalCalls}
            trend="All Time"
            icon={<PhoneCall className="w-6 h-6 text-purple-600" />}
            color="purple"
          />
        </div>

        {/* UPGRADE 3: Chart Hero Section -> CERAMIC FLOATING CHART */}
        <div className="bg-white/50 rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-slate-200/60 p-8 relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <TrendingUp className="w-32 h-32 text-indigo-900" />
          </div>

          <div className="flex justify-between items-end mb-8 relative z-10">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 tracking-tight mb-1">Team Skill Trend</h3>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "flex items-center px-2 py-1 rounded-md text-sm font-bold border",
                  stats.trendPercent >= 0
                    ? "text-emerald-600 bg-emerald-50 border-emerald-100"
                    : "text-red-600 bg-red-50 border-red-100"
                )}>
                  <ArrowUpRight className={cn("w-4 h-4 mr-1", stats.trendPercent < 0 && "rotate-90")} />
                  {Math.abs(stats.trendPercent)}%
                </span>
                <p className="text-slate-500 text-sm font-medium">
                  {stats.trendPercent >= 0 ? 'Performance is up this week' : 'Performance is down this week'}
                </p>
              </div>
            </div>
          </div>

          <div className="h-[320px] w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 13, fontWeight: 500 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 13, fontWeight: 500 }} domain={[0, 100]} />
                <Tooltip
                  cursor={{ stroke: '#4f46e5', strokeWidth: 1, strokeDasharray: '4 4' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                  itemStyle={{ color: '#4f46e5', fontWeight: 'bold' }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#4f46e5"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorScore)"
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* UPGRADE 4: Active Roster (Floating Strips) */}
        <div>
          <div className="px-1 py-4 flex justify-between items-center mb-2">
            <h3 className="text-lg font-bold text-slate-900">Active Roster</h3>
            <span className="text-sm text-slate-500 font-medium">{reports.length} Recent Calls</span>
          </div>

          <div className="overflow-x-auto pb-4">
            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-8">Agent</th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest">Role</th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI Score</th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-3 text-right text-[10px] font-bold text-slate-400 uppercase tracking-widest pr-8">Action</th>
                </tr>
              </thead>
              <tbody className="space-y-2">
                {reports.map((report, idx) => (
                  <tr key={idx} className="group hover:bg-slate-50 transition-colors duration-200">
                    <td className="px-6 py-4 rounded-l-xl border-y border-l border-slate-100 group-hover:border-slate-200 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs ring-1 ring-slate-200">
                          {report.agent_name ? report.agent_name.charAt(0).toUpperCase() : '?'}
                        </div>
                        <div>
                          <span className="block text-sm font-semibold text-slate-900">{report.agent_name || 'Unknown'}</span>
                          <span className="block text-[10px] text-slate-400">{report.filename ? report.filename.split('_')[1] : 'ID: ' + idx}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 border-y border-slate-100 group-hover:border-slate-200 transition-colors">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500">
                        Sales Rep
                      </span>
                    </td>
                    <td className="px-6 py-4 border-y border-slate-100 group-hover:border-slate-200 transition-colors">
                      <ScoreBadge score={report.overall_score} />
                    </td>
                    <td className="px-6 py-4 border-y border-slate-100 group-hover:border-slate-200 transition-colors">
                      <div className="text-xs text-slate-500 font-medium">
                        {report.date}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {report.time}
                      </div>
                    </td>
                    <td className="px-6 py-4 rounded-r-xl border-y border-r border-slate-100 group-hover:border-slate-200 transition-colors text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/report/${report.filename}`}
                          className="inline-flex items-center justify-center text-sm font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-lg transition-colors"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => handleDelete(report.filename)}
                          className="inline-flex items-center justify-center text-sm font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-lg transition-colors"
                          title="Delete Report"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && !loading && (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500 text-sm bg-white rounded-2xl border border-slate-100 shadow-sm">
                      No reports found. Upload a call to generate data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}

function StatCard({ title, value, trend, icon, color }) {
  return (
    <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200/60 shadow-[0_2px_8px_rgba(0,0,0,0.04)] border-t-white/50 p-6 transition-all hover:shadow-md hover:-translate-y-0.5 group">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-full bg-${color}-50 border border-${color}-100/50`}>
          {icon}
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-full bg-${color}-50 text-${color}-700 border border-${color}-100`}>
          {trend}
        </span>
      </div>
      <div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase mb-1">{title}</p>
        <h3 className="text-4xl font-light text-slate-900 tracking-tight">{value}</h3>
      </div>
    </div>
  );
}

function ScoreBadge({ score }) {
  let classes = "";
  if (score >= 90) classes = "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-emerald-100";
  else if (score >= 70) classes = "bg-blue-50 text-blue-700 border-blue-200 shadow-blue-100";
  else if (score >= 50) classes = "bg-amber-50 text-amber-700 border-amber-200 shadow-amber-100";
  else classes = "bg-red-50 text-red-700 border-red-200 shadow-red-100";

  return (
    <div className="flex items-center gap-2">
      <span className={cn("inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border shadow-sm", classes)}>
        {score}
      </span>
      {score >= 90 && (
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
      )}
    </div>
  )
}
