import { useEffect, useState, useCallback } from "react";
import Layout from "../components/Layout";
import { analyticsAPI } from "../services/api";
import toast from "react-hot-toast";
import {
  TrendingUp, IndianRupee, ShoppingCart, Package,
  RefreshCw, AlertTriangle, CheckCircle2, Clock,
  BarChart2, PieChart, Activity,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart as RPieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n ?? 0);

const fmtShort = (n) => {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
};

const URGENCY_STYLE = {
  CRITICAL: { bg: "bg-red-100",   text: "text-red-700",   border: "border-red-200",   label: "Critical"  },
  WARNING:  { bg: "bg-amber-100", text: "text-amber-700", border: "border-amber-200", label: "Warning"   },
  LOW:      { bg: "bg-blue-100",  text: "text-blue-700",  border: "border-blue-200",  label: "Low"       },
  OK:       { bg: "bg-brand-100", text: "text-brand-700", border: "border-brand-200", label: "Healthy"   },
};

const PIE_COLORS = ["#16a34a","#2563eb","#d97706","#dc2626","#7c3aed","#0891b2","#be185d","#65a30d"];

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-4 py-3 text-sm font-body">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="text-xs">
          {p.name}: {p.name === "Revenue" ? fmtShort(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, color, sub, delay }) => {
  const colors = {
    green: { bg: "bg-brand-50", icon: "bg-brand-100 text-brand-600", val: "text-brand-700" },
    blue:  { bg: "bg-blue-50",  icon: "bg-blue-100  text-blue-600",  val: "text-blue-700"  },
    amber: { bg: "bg-amber-50", icon: "bg-amber-100 text-amber-600", val: "text-amber-700" },
    purple:{ bg: "bg-purple-50",icon: "bg-purple-100 text-purple-600",val:"text-purple-700"},
  };
  const c = colors[color] || colors.green;
  return (
    <div className={`${c.bg} rounded-2xl p-5 border border-white shadow-sm
                     animate-fade-up opacity-0-init`}
         style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.icon}`}>
          <Icon size={18} />
        </div>
        {sub && <span className="text-xs text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100">{sub}</span>}
      </div>
      <p className={`text-2xl font-display font-bold ${c.val}`}>{value}</p>
      <p className="text-gray-500 text-sm mt-0.5">{label}</p>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const Analytics = () => {
  const [report, setReport]       = useState(null);
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [days, setDays]           = useState(30);
  const [activeTab, setActiveTab] = useState("sales"); // sales | demand

  const fetchData = useCallback(async (d = days, silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [repRes, foreRes] = await Promise.all([
        analyticsAPI.getSalesReport(d),
        analyticsAPI.getDemandForecasts(),
      ]);
      setReport(repRes.data.data);
      setForecasts(foreRes.data.data ?? []);
    } catch {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [days]);

  useEffect(() => { fetchData(days); }, []);

  const handleDaysChange = (d) => {
    setDays(d);
    fetchData(d, true);
  };

  const criticalCount = forecasts.filter(f => f.urgency === "CRITICAL").length;
  const warningCount  = forecasts.filter(f => f.urgency === "WARNING").length;

  if (loading) return (
    <Layout>
      <div className="p-8 space-y-6">
        <div className="h-9 w-48 bg-gray-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-2xl animate-pulse" />)}
        </div>
        <div className="h-72 bg-gray-200 rounded-2xl animate-pulse" />
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto space-y-7">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-400 text-sm mt-1">AI-powered insights from your sales data</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Period selector */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              {[7, 30, 90].map(d => (
                <button key={d} onClick={() => handleDaysChange(d)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition
                    ${days === d ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                  {d}d
                </button>
              ))}
            </div>
            <button onClick={() => fetchData(days, true)} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border
                         border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition
                         shadow-sm disabled:opacity-60">
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Stat Cards ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard label="Total Revenue"   value={fmt(report?.totalRevenue)}   icon={IndianRupee}  color="green"  sub={`${days}d`} delay={0}   />
          <StatCard label="Total Orders"    value={report?.totalOrders ?? 0}    icon={ShoppingCart} color="blue"   sub={`${days}d`} delay={100} />
          <StatCard label="Units Sold"      value={report?.totalUnitsSold ?? 0} icon={Package}      color="amber"  sub={`${days}d`} delay={200} />
          <StatCard label="Avg Order Value" value={fmt(report?.avgOrderValue)}  icon={TrendingUp}   color="purple" sub="per order"  delay={300} />
        </div>

        {/* ── Tab switcher ─────────────────────────────────────────────────── */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          {[
            { key: "sales",  label: "Sales Analytics",    icon: BarChart2  },
            { key: "demand", label: "Demand Forecast",     icon: Activity   },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition
                ${activeTab === key ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SALES ANALYTICS TAB                                               */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "sales" && (
          <div className="space-y-6">

            {/* Daily Revenue Line Chart */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6
                            animate-fade-up opacity-0-init" style={{ animationFillMode: "forwards" }}>
              <div className="flex items-center gap-2 mb-5">
                <Activity size={18} className="text-brand-500" />
                <h2 className="font-display font-bold text-gray-900 text-lg">Daily Revenue</h2>
                <span className="ml-auto text-xs text-gray-400">Last {days} days</span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={report?.dailySales ?? []} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }}
                    tickFormatter={d => d.slice(5)} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={fmtShort} width={56} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="revenue" name="Revenue"
                    stroke="#16a34a" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom grid: Top Products + Category Pie */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

              {/* Top Products Bar Chart */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-5">
                  <BarChart2 size={18} className="text-blue-500" />
                  <h2 className="font-display font-bold text-gray-900 text-lg">Top Products</h2>
                  <span className="ml-auto text-xs text-gray-400">By revenue</span>
                </div>
                {(report?.topProducts ?? []).length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={report?.topProducts?.slice(0, 6) ?? []}
                      layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={fmtShort} />
                      <YAxis type="category" dataKey="productName" width={110}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        tickFormatter={n => n.length > 14 ? n.slice(0, 14) + "…" : n} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Category Pie Chart */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-5">
                  <PieChart size={18} className="text-purple-500" />
                  <h2 className="font-display font-bold text-gray-900 text-lg">Sales by Category</h2>
                </div>
                {(report?.salesByCategory ?? []).length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No data yet</div>
                ) : (
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="55%" height={220}>
                      <RPieChart>
                        <Pie data={report?.salesByCategory ?? []} dataKey="revenue"
                          nameKey="category" cx="50%" cy="50%"
                          innerRadius={55} outerRadius={90} paddingAngle={3}>
                          {(report?.salesByCategory ?? []).map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => fmtShort(v)} />
                      </RPieChart>
                    </ResponsiveContainer>
                    {/* Legend */}
                    <div className="flex-1 space-y-2">
                      {(report?.salesByCategory ?? []).slice(0, 6).map((cat, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="text-xs text-gray-600 truncate max-w-[100px]">{cat.category}</span>
                          </div>
                          <span className="text-xs font-semibold text-gray-800">
                            {cat.percentage?.toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* DEMAND FORECAST TAB                                               */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "demand" && (
          <div className="space-y-5">

            {/* Alert banner */}
            {(criticalCount > 0 || warningCount > 0) && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200
                               rounded-2xl px-5 py-4 animate-fade-up"
                   style={{ animationFillMode: "forwards" }}>
                <AlertTriangle size={20} className="text-red-500 shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 text-sm">Stock running out soon!</p>
                  <p className="text-red-600 text-xs mt-0.5">
                    {criticalCount > 0 && `${criticalCount} product${criticalCount > 1 ? "s" : ""} critically low (≤3 days)`}
                    {criticalCount > 0 && warningCount > 0 && " · "}
                    {warningCount > 0 && `${warningCount} product${warningCount > 1 ? "s" : ""} running low (≤7 days)`}
                  </p>
                </div>
              </div>
            )}

            {/* Demand table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden
                            animate-fade-up opacity-0-init" style={{ animationFillMode: "forwards" }}>
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-display font-bold text-gray-900 text-lg">Demand Forecast</h2>
                <p className="text-gray-400 text-xs mt-0.5">
                  Based on last 30 days of sales velocity
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-gray-400
                                    bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-6 py-3 font-semibold">Product</th>
                      <th className="text-center px-4 py-3 font-semibold">Stock</th>
                      <th className="text-center px-4 py-3 font-semibold">Avg Daily Sales</th>
                      <th className="text-center px-4 py-3 font-semibold">Days Until Stockout</th>
                      <th className="text-center px-4 py-3 font-semibold">Suggested Restock</th>
                      <th className="text-center px-4 py-3 font-semibold">Urgency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {forecasts.map((f) => {
                      const s = URGENCY_STYLE[f.urgency] || URGENCY_STYLE.OK;
                      return (
                        <tr key={f.productId}
                          className={`hover:bg-gray-50/70 transition
                            ${f.urgency === "CRITICAL" ? "bg-red-50/40" :
                              f.urgency === "WARNING"  ? "bg-amber-50/30" : ""}`}>
                          <td className="px-6 py-3.5">
                            <p className="font-semibold text-gray-800 truncate max-w-[200px]">
                              {f.productName}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {f.unitsSoldLast30Days} units sold last 30d
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`font-bold text-base
                              ${f.currentStock === 0 ? "text-red-600" :
                                f.urgency !== "OK" ? "text-amber-600" : "text-gray-800"}`}>
                              {f.currentStock}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center text-gray-600">
                            {f.avgDailySales.toFixed(1)} / day
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`font-bold
                              ${f.daysUntilStockout <= 3  ? "text-red-600" :
                                f.daysUntilStockout <= 7  ? "text-amber-600" :
                                f.daysUntilStockout >= 999 ? "text-gray-400" : "text-gray-800"}`}>
                              {f.daysUntilStockout >= 999 ? "∞" : `${f.daysUntilStockout}d`}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            {f.suggestedRestockQty > 0 ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold
                                               bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                                +{f.suggestedRestockQty} units
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">Sufficient</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                              rounded-full text-xs font-bold border
                                              ${s.bg} ${s.text} ${s.border}`}>
                              {f.urgency === "OK"
                                ? <CheckCircle2 size={11} />
                                : <AlertTriangle size={11} />}
                              {s.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400 text-right">
                {forecasts.length} products analysed
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
};

export default Analytics;
