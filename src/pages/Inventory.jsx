import { useEffect, useState, useCallback } from "react";
import Layout from "../components/Layout";
import { inventoryAPI, analyticsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
  Warehouse, Search, AlertTriangle, CheckCircle2,
  RefreshCw, Pencil, X, Layers, Bell, TrendingDown,
  Zap, ArrowRight,
} from "lucide-react";

// ─── Update Stock Modal ───────────────────────────────────────────────────────
const UpdateModal = ({ item, onClose, onSaved }) => {
  const [form, setForm]     = useState({ quantity: item.quantity, threshold: item.threshold });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.quantity < 0 || form.threshold < 0) {
      toast.error("Values cannot be negative");
      return;
    }
    setSaving(true);
    try {
      await inventoryAPI.update(item.productId, {
        quantity:  parseInt(form.quantity,  10),
        threshold: parseInt(form.threshold, 10),
      });
      toast.success("Inventory updated!");
      onSaved();
    } catch {
      toast.error("Failed to update inventory");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7
                      animate-fade-up" style={{ animationFillMode: "forwards" }}>

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="font-display font-bold text-gray-900 text-xl">Update Stock</h2>
            <p className="text-brand-600 font-semibold text-sm mt-0.5 truncate max-w-[220px]">
              {item.productName}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100
                       hover:bg-gray-200 text-gray-500 transition">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quantity */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Current Quantity
            </label>
            <div className="relative">
              <Layers size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="number" min="0"
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>
          </div>

          {/* Threshold */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Low Stock Threshold
            </label>
            <div className="relative">
              <Bell size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="number" min="0"
                value={form.threshold}
                onChange={(e) => setForm((p) => ({ ...p, threshold: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Alert triggers when quantity ≤ threshold
            </p>
          </div>

          {/* Preview bar */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Stock level</span>
              <span className="font-semibold">
                {form.quantity} / {form.threshold} (threshold)
              </span>
            </div>
            {(() => {
              const pct = form.threshold > 0
                ? Math.min(100, Math.round((form.quantity / form.threshold) * 100))
                : 100;
              const bar = pct <= 30 ? "bg-red-400" : pct <= 75 ? "bg-amber-400" : "bg-brand-500";
              return (
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${bar} transition-all duration-300`}
                    style={{ width: `${pct}%` }} />
                </div>
              );
            })()}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium
                         text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white
                         text-sm font-semibold transition shadow-lg shadow-brand-200
                         disabled:opacity-60 flex items-center justify-center gap-2">
              {saving
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</>
                : "Update Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Stock level bar ──────────────────────────────────────────────────────────
const StockBar = ({ quantity, threshold }) => {
  const pct = threshold > 0
    ? Math.min(100, Math.round((quantity / threshold) * 100))
    : 100;
  const bar   = pct <= 30 ? "bg-red-400"   : pct <= 75 ? "bg-amber-400" : "bg-brand-500";
  const label = pct <= 30 ? "text-red-600" : pct <= 75 ? "text-amber-600" : "text-brand-600";
  return (
    <div className="flex items-center gap-3 w-36">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${bar} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-bold ${label} w-8 text-right`}>{pct}%</span>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const Inventory = () => {
  const { isAdmin }                 = useAuth();
  const [inventory, setInventory]   = useState([]);
  const [filtered, setFiltered]     = useState([]);
  const [forecasts, setForecasts]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState("");
  const [filter, setFilter]         = useState("all");
  const [editItem, setEditItem]     = useState(null);

  const fetchInventory = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [invRes, foreRes] = await Promise.all([
        inventoryAPI.getAll(),
        analyticsAPI.getDemandForecasts(),
      ]);
      setInventory(invRes.data.data ?? []);
      setForecasts((foreRes.data.data ?? []).filter(f => f.urgency !== "OK").slice(0, 5));
    } catch {
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  // Client-side filter
  useEffect(() => {
    let list = [...inventory];
    if (search) list = list.filter((i) =>
      i.productName.toLowerCase().includes(search.toLowerCase())
    );
    if (filter === "low") list = list.filter((i) => i.lowStock);
    if (filter === "ok")  list = list.filter((i) => !i.lowStock);
    setFiltered(list);
  }, [inventory, search, filter]);

  const lowCount = inventory.filter((i) => i.lowStock).length;

  const onSaved = () => {
    setEditItem(null);
    fetchInventory(true);
  };

  // ── Skeleton ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <Layout>
        <div className="p-8 space-y-6">
          <div className="h-9 w-40 bg-gray-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-3 gap-5">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-28 bg-gray-200 rounded-2xl animate-pulse" />
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-2xl animate-pulse" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto space-y-6">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">Inventory</h1>
            <p className="text-gray-400 text-sm mt-1">{inventory.length} products tracked</p>
          </div>
          <button
            onClick={() => fetchInventory(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border
                       border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition
                       shadow-sm disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* ── Summary Cards ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            {
              label: "Total Products",
              value: inventory.length,
              icon: Warehouse,
              bg: "bg-blue-50", iconBg: "bg-blue-100 text-blue-600", val: "text-blue-700",
              delay: 0,
            },
            {
              label: "Low Stock Alerts",
              value: lowCount,
              icon: AlertTriangle,
              bg: "bg-amber-50", iconBg: "bg-amber-100 text-amber-600", val: "text-amber-700",
              delay: 100,
            },
            {
              label: "Healthy Stock",
              value: inventory.length - lowCount,
              icon: CheckCircle2,
              bg: "bg-brand-50", iconBg: "bg-brand-100 text-brand-600", val: "text-brand-700",
              delay: 200,
            },
          ].map(({ label, value, icon: Icon, bg, iconBg, val, delay }) => (
            <div key={label}
              className={`${bg} rounded-2xl p-5 border border-white shadow-sm
                          flex items-center gap-4 animate-fade-up opacity-0-init`}
              style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
                <Icon size={22} />
              </div>
              <div>
                <p className={`text-3xl font-display font-bold ${val}`}>{value}</p>
                <p className="text-gray-500 text-sm">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── AI Restock Panel ────────────────────────────────────────────── */}
        {forecasts.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200
                           rounded-2xl p-5 animate-fade-up opacity-0-init"
               style={{ animationDelay: "250ms", animationFillMode: "forwards" }}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center">
                <Zap size={16} className="text-amber-600" />
              </div>
              <div>
                <p className="font-display font-bold text-amber-900 text-sm">AI Restock Suggestions</p>
                <p className="text-amber-600 text-xs">Based on last 30 days sales velocity</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {forecasts.map((f) => (
                <div key={f.productId}
                  className={`bg-white rounded-xl p-3.5 border
                    ${f.urgency === "CRITICAL" ? "border-red-200" :
                      f.urgency === "WARNING"  ? "border-amber-200" : "border-blue-200"}`}>
                  <p className="font-semibold text-gray-800 text-xs truncate">{f.productName}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <p className="text-xs text-gray-400">Stock left</p>
                      <p className={`font-bold text-sm
                        ${f.urgency === "CRITICAL" ? "text-red-600" : "text-amber-600"}`}>
                        {f.currentStock} units
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Order</p>
                      <p className="font-bold text-sm text-blue-600">+{f.suggestedRestockQty}</p>
                    </div>
                  </div>
                  <div className={`mt-2 text-center text-xs font-bold px-2 py-0.5 rounded-full
                    ${f.urgency === "CRITICAL"
                      ? "bg-red-100 text-red-600"
                      : f.urgency === "WARNING"
                        ? "bg-amber-100 text-amber-600"
                        : "bg-blue-100 text-blue-600"}`}>
                    {f.daysUntilStockout >= 999 ? "No sales data" : `~${f.daysUntilStockout}d left`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Table Card ──────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden
                        animate-fade-up opacity-0-init"
             style={{ animationDelay: "300ms", animationFillMode: "forwards" }}>

          {/* Table toolbar */}
          <div className="flex flex-col sm:flex-row gap-3 px-6 py-4 border-b border-gray-100">
            {/* Search */}
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              {[
                { key: "all", label: "All" },
                { key: "low", label: `Low Stock ${lowCount > 0 ? `(${lowCount})` : ""}` },
                { key: "ok",  label: "Healthy" },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition
                    ${filter === key
                      ? "bg-white text-gray-800 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Warehouse size={44} className="mb-3 opacity-30" />
              <p className="font-semibold text-gray-600 text-sm">No items found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-gray-400
                                  bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-semibold">Product</th>
                    <th className="text-center px-4 py-3 font-semibold">Quantity</th>
                    <th className="text-center px-4 py-3 font-semibold">Threshold</th>
                    <th className="text-center px-4 py-3 font-semibold">Stock Level</th>
                    <th className="text-center px-4 py-3 font-semibold">Status</th>
                    {isAdmin() && (
                      <th className="text-center px-4 py-3 font-semibold">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((item, i) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-gray-50/60 transition
                        ${item.lowStock ? "bg-amber-50/30" : ""}`}
                    >
                      {/* Product name */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                            ${item.lowStock ? "bg-amber-100" : "bg-brand-50"}`}>
                            <Warehouse size={15}
                              className={item.lowStock ? "text-amber-500" : "text-brand-500"} />
                          </div>
                          <span className="font-semibold text-gray-800 truncate max-w-[200px]">
                            {item.productName}
                          </span>
                        </div>
                      </td>

                      {/* Quantity */}
                      <td className="px-4 py-4 text-center">
                        <span className={`font-bold text-base
                          ${item.quantity === 0
                            ? "text-red-600"
                            : item.lowStock
                              ? "text-amber-600"
                              : "text-gray-800"
                          }`}>
                          {item.quantity}
                        </span>
                      </td>

                      {/* Threshold */}
                      <td className="px-4 py-4 text-center text-gray-500 font-medium">
                        {item.threshold}
                      </td>

                      {/* Bar */}
                      <td className="px-4 py-4">
                        <div className="flex justify-center">
                          <StockBar quantity={item.quantity} threshold={item.threshold} />
                        </div>
                      </td>

                      {/* Status badge */}
                      <td className="px-4 py-4 text-center">
                        {item.quantity === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full
                                            bg-red-100 text-red-600 text-xs font-bold">
                            Out of Stock
                          </span>
                        ) : item.lowStock ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full
                                            bg-amber-100 text-amber-700 text-xs font-bold">
                            <AlertTriangle size={11} /> Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full
                                            bg-brand-100 text-brand-700 text-xs font-bold">
                            <CheckCircle2 size={11} /> Healthy
                          </span>
                        )}
                      </td>

                      {/* Edit (admin) */}
                      {isAdmin() && (
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => setEditItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                                       bg-gray-100 hover:bg-brand-50 hover:text-brand-600
                                       text-gray-600 text-xs font-medium transition"
                          >
                            <Pencil size={12} /> Update
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer count */}
          {filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400 text-right">
              {filtered.length} of {inventory.length} items
            </div>
          )}
        </div>
      </div>

      {/* Update modal */}
      {editItem && (
        <UpdateModal item={editItem} onClose={() => setEditItem(null)} onSaved={onSaved} />
      )}
    </Layout>
  );
};

export default Inventory;
