import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import { dashboardAPI, orderAPI } from "../services/api";
import {
  Package, ShoppingCart, TrendingUp, AlertTriangle,
  IndianRupee, RefreshCw, ArrowRight, Clock,
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n ?? 0);

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  });

const statusBadge = (s) =>
  ({ COMPLETED: "bg-brand-100 text-brand-700",
     PENDING:   "bg-amber-100 text-amber-700",
     CANCELLED: "bg-red-100   text-red-600",
  }[s] ?? "bg-gray-100 text-gray-600");

// ─── Component ────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const navigate              = useNavigate();
  const [stats, setStats]     = useState(null);
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [sRes, oRes] = await Promise.all([
        dashboardAPI.getStats(),
        orderAPI.getAll(),
      ]);
      setStats(sRes.data.data);
      setOrders((oRes.data.data ?? []).slice(0, 5));
    } catch {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <Layout>
        <div className="p-8 space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-36 bg-gray-200 rounded-2xl animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-5">
            <div className="col-span-2 h-80 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-80 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto space-y-8">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long", day: "numeric", month: "long", year: "numeric",
              })}
            </p>
          </div>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border
                       border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition
                       shadow-sm disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* ── Stat Cards ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard label="Total Products"  value={stats?.totalProducts ?? 0}    icon={Package}      color="blue"  delay={0}   />
          <StatCard label="Total Orders"    value={stats?.totalOrders ?? 0}      icon={ShoppingCart} color="green" delay={100} />
          <StatCard label="Today's Sales"   value={fmt(stats?.todaySales)}       icon={IndianRupee}  color="amber" sub="Today"       delay={200} />
          <StatCard label="Month Sales"     value={fmt(stats?.monthSales)}       icon={TrendingUp}   color="green" sub="This month"  delay={300} />
        </div>

        {/* ── Main Grid ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Recent Orders */}
          <div
            className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm
                        animate-fade-up opacity-0-init"
            style={{ animationDelay: "400ms", animationFillMode: "forwards" }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <Clock size={18} className="text-gray-400" />
                <h2 className="font-display font-bold text-gray-900 text-lg">Recent Orders</h2>
              </div>
              <button
                onClick={() => navigate("/orders")}
                className="text-sm text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium"
              >
                View all <ArrowRight size={14} />
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <ShoppingCart size={36} className="mb-3 opacity-40" />
                <p className="text-sm">No orders yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate("/orders")}
                    className="flex items-center justify-between px-6 py-4
                               hover:bg-gray-50/70 transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-brand-50 rounded-xl flex items-center justify-center
                                      group-hover:bg-brand-100 transition">
                        <ShoppingCart size={16} className="text-brand-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">
                          {order.customerName || "Walk-in Customer"}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{fmtDate(order.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-gray-800">{fmt(order.totalAmount)}</span>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusBadge(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Alert */}
          <div
            className="bg-white rounded-2xl border border-gray-100 shadow-sm
                        animate-fade-up opacity-0-init"
            style={{ animationDelay: "500ms", animationFillMode: "forwards" }}
          >
            <div className="flex items-center gap-2.5 px-6 py-5 border-b border-gray-100">
              <AlertTriangle size={18} className="text-amber-500" />
              <h2 className="font-display font-bold text-gray-900 text-lg">Low Stock</h2>
              {stats?.lowStockCount > 0 && (
                <span className="ml-auto bg-red-100 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full">
                  {stats.lowStockCount}
                </span>
              )}
            </div>

            {!stats?.lowStockItems?.length ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <Package size={36} className="mb-3 opacity-40" />
                <p className="text-sm">All stock levels healthy ✓</p>
              </div>
            ) : (
              <div className="px-4 py-3 space-y-2 max-h-72 overflow-y-auto">
                {stats.lowStockItems.map((item) => {
                  const pct      = Math.min(100, Math.round((item.quantity / item.threshold) * 100));
                  const barColor = pct <= 30 ? "bg-red-400" : pct <= 60 ? "bg-amber-400" : "bg-brand-400";
                  return (
                    <div
                      key={item.id}
                      onClick={() => navigate("/inventory")}
                      className="p-3.5 rounded-xl bg-gray-50 hover:bg-amber-50 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-gray-800 truncate pr-2">
                          {item.productName}
                        </p>
                        <span className="text-xs font-bold text-red-600 shrink-0">
                          {item.quantity} left
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Threshold: {item.threshold} units</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="px-6 py-4 border-t border-gray-100">
              <button
                onClick={() => navigate("/inventory")}
                className="w-full text-sm text-brand-600 hover:text-brand-700
                           font-medium flex items-center justify-center gap-1"
              >
                Manage inventory <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Quick Action Banner ─────────────────────────────────────────── */}
        <div
          className="bg-gradient-to-r from-brand-800 to-brand-700 rounded-2xl p-6
                      flex flex-col sm:flex-row items-center justify-between gap-4
                      animate-fade-up opacity-0-init"
          style={{ animationDelay: "600ms", animationFillMode: "forwards" }}
        >
          <div>
            <h3 className="font-display text-white text-xl font-bold">Ready to bill a customer?</h3>
            <p className="text-brand-300 text-sm mt-1">
              Create a new order — inventory updates automatically.
            </p>
          </div>
          <button
            onClick={() => navigate("/orders")}
            className="shrink-0 flex items-center gap-2 bg-brand-400 hover:bg-brand-300
                       text-brand-900 font-bold text-sm px-6 py-3 rounded-xl transition
                       shadow-lg shadow-brand-900/30"
          >
            <ShoppingCart size={16} />
            New Order
          </button>
        </div>

      </div>
    </Layout>
  );
};

export default Dashboard;
