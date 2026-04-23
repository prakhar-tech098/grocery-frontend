import { useEffect, useState, useCallback } from "react";
import Layout from "../components/Layout";
import { orderAPI, productAPI, analyticsAPI } from "../services/api";
import toast from "react-hot-toast";
import {
  ShoppingCart, Plus, X, Trash2, Search,
  RefreshCw, ChevronDown, IndianRupee,
  Package, User, Clock, CheckCircle2,
  AlertCircle, XCircle, Eye, Sparkles,
} from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(n ?? 0);

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

const STATUS_STYLE = {
  COMPLETED: { bg: "bg-brand-100 text-brand-700",  icon: CheckCircle2 },
  PENDING:   { bg: "bg-amber-100 text-amber-700",  icon: Clock        },
  CANCELLED: { bg: "bg-red-100   text-red-600",    icon: XCircle      },
};

// ─── Order Detail Modal ───────────────────────────────────────────────────────
const OrderDetailModal = ({ order, onClose, onCancelled }) => {
  const [cancelling, setCancelling] = useState(false);
  const s = STATUS_STYLE[order.status] ?? STATUS_STYLE.COMPLETED;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await orderAPI.cancel(order.id);
      toast.success("Order cancelled");
      onCancelled();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to cancel order");
      setCancelling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto
                      animate-fade-up" style={{ animationFillMode: "forwards" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
          <div>
            <h2 className="font-display font-bold text-gray-900 text-xl">Order #{order.id}</h2>
            <p className="text-gray-400 text-xs mt-0.5">{fmtDate(order.createdAt)}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100
                       hover:bg-gray-200 text-gray-500 transition">
            <X size={16} />
          </button>
        </div>

        <div className="px-7 py-5 space-y-5">
          {/* Customer + Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center">
                <User size={16} className="text-brand-600" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Customer</p>
                <p className="font-semibold text-gray-800 text-sm">
                  {order.customerName || "Walk-in Customer"}
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
                              text-xs font-bold ${s.bg}`}>
              <s.icon size={12} />
              {order.status}
            </span>
          </div>

          {/* Items */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Items
            </p>
            <div className="space-y-2">
              {order.items?.map((item, i) => (
                <div key={i}
                  className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{item.productName}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {fmt(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-gray-800">{fmt(item.subtotal)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="flex items-center justify-between bg-brand-50 rounded-2xl px-5 py-4
                           border border-brand-100">
            <span className="font-semibold text-brand-800">Total Amount</span>
            <span className="font-display font-bold text-brand-700 text-2xl">
              {fmt(order.totalAmount)}
            </span>
          </div>

          {/* Cancel button */}
          {order.status === "COMPLETED" && (
            <button onClick={handleCancel} disabled={cancelling}
              className="w-full py-3 rounded-xl border-2 border-red-200 text-red-500
                         hover:bg-red-50 text-sm font-semibold transition
                         disabled:opacity-60 flex items-center justify-center gap-2">
              {cancelling
                ? <><div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />Cancelling...</>
                : <><XCircle size={16} /> Cancel Order</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Create Order Modal ───────────────────────────────────────────────────────
const CreateOrderModal = ({ onClose, onCreated }) => {
  const [products, setProducts]         = useState([]);
  const [loadingProds, setLoadingProds] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [items, setItems]               = useState([{ productId: "", quantity: 1 }]);
  const [placing, setPlacing]           = useState(false);
  const [search, setSearch]             = useState("");
  const [recsMap, setRecsMap]           = useState({});
  const [suggestions, setSuggestions]   = useState([]);

  useEffect(() => {
    Promise.all([productAPI.getAll(), analyticsAPI.getAllRecommendations()])
      .then(([pr, rr]) => {
        setProducts(pr.data.data ?? []);
        setRecsMap(rr.data.data ?? {});
      })
      .catch(() => toast.error("Failed to load products"))
      .finally(() => setLoadingProds(false));
  }, []);

  // Update suggestions whenever items change
  useEffect(() => {
    const addedIds = new Set(items.map(i => String(i.productId)).filter(Boolean));
    const seen = new Set();
    const recs = [];
    for (const id of addedIds) {
      const list = recsMap[id] ?? recsMap[Number(id)] ?? [];
      for (const r of list) {
        if (!addedIds.has(String(r.productId)) && !seen.has(r.productId)) {
          seen.add(r.productId);
          recs.push(r);
        }
      }
    }
    setSuggestions(recs.slice(0, 3));
  }, [items, recsMap]);

  const addItem = () =>
    setItems((p) => [...p, { productId: "", quantity: 1 }]);

  const removeItem = (i) =>
    setItems((p) => p.filter((_, idx) => idx !== i));

  const updateItem = (i, field, value) =>
    setItems((p) => p.map((it, idx) => idx === i ? { ...it, [field]: value } : it));

  // Calculate live total
  const total = items.reduce((sum, item) => {
    const p = products.find((p) => String(p.id) === String(item.productId));
    return sum + (p ? p.price * (item.quantity || 0) : 0);
  }, 0);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.productId && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error("Add at least one product");
      return;
    }
    setPlacing(true);
    try {
      await orderAPI.create({
        customerName: customerName.trim() || null,
        items: validItems.map((i) => ({
          productId: parseInt(i.productId, 10),
          quantity:  parseInt(i.quantity,  10),
        })),
      });
      toast.success("Order placed successfully!");
      onCreated();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to place order");
      setPlacing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto
                      animate-fade-up" style={{ animationFillMode: "forwards" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div>
            <h2 className="font-display font-bold text-gray-900 text-xl">New Order</h2>
            <p className="text-gray-400 text-xs mt-0.5">Select products and quantities</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100
                       hover:bg-gray-200 text-gray-500 transition">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-7 py-5 space-y-5">

          {/* Customer name */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Customer Name (optional)
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>
          </div>

          {/* Product search */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Search Products
            </label>
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter product list..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>
          </div>

          {/* Order items */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Order Items
            </label>
            <div className="space-y-3">
              {items.map((item, i) => {
                const selectedProduct = products.find((p) => String(p.id) === String(item.productId));
                return (
                  <div key={i} className="flex gap-2 items-start">
                    {/* Product select */}
                    <div className="relative flex-1">
                      <Package size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <select
                        value={item.productId}
                        onChange={(e) => updateItem(i, "productId", e.target.value)}
                        className="w-full pl-8 pr-8 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                                   text-sm appearance-none focus:outline-none focus:ring-2
                                   focus:ring-brand-400 transition"
                      >
                        <option value="">Select product</option>
                        {(search ? filteredProducts : products).map((p) => (
                          <option key={p.id} value={p.id}
                            disabled={p.stockQuantity === 0}>
                            {p.name} — {fmt(p.price)} {p.stockQuantity === 0 ? "(Out of stock)" : `(${p.stockQuantity} left)`}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity */}
                    <input
                      type="number" min="1"
                      max={selectedProduct?.stockQuantity ?? 999}
                      value={item.quantity}
                      onChange={(e) => updateItem(i, "quantity", e.target.value)}
                      className="w-20 px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                                 text-sm text-center focus:outline-none focus:ring-2
                                 focus:ring-brand-400 transition"
                    />

                    {/* Remove */}
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItem(i)}
                        className="w-10 h-10 flex items-center justify-center rounded-xl
                                   bg-red-50 hover:bg-red-100 text-red-400 transition shrink-0">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add item */}
            <button type="button" onClick={addItem}
              className="mt-3 flex items-center gap-1.5 text-sm text-brand-600
                         hover:text-brand-700 font-medium transition">
              <Plus size={15} /> Add another item
            </button>
          </div>

          {/* Frequently bought together */}
          {suggestions.length > 0 && (
            <div className="bg-brand-50 border border-brand-100 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-brand-600" />
                <p className="text-xs font-bold text-brand-700 uppercase tracking-wider">
                  Frequently bought together
                </p>
              </div>
              <div className="space-y-2">
                {suggestions.map((rec) => (
                  <div key={rec.productId}
                    className="flex items-center justify-between bg-white rounded-lg px-3 py-2.5
                               border border-brand-100">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{rec.productName}</p>
                      <p className="text-xs text-gray-400">
                        {fmt(rec.price)} · {rec.confidence?.toFixed(0)}% of similar orders
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setItems(p => [...p, { productId: String(rec.productId), quantity: 1 }])}
                      className="flex items-center gap-1 text-xs font-bold text-brand-600
                                 hover:text-brand-700 bg-brand-50 hover:bg-brand-100
                                 px-3 py-1.5 rounded-lg transition border border-brand-200">
                      <Plus size={12} /> Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live total */}
          <div className="bg-brand-50 border border-brand-100 rounded-2xl px-5 py-4
                           flex items-center justify-between">
            <div>
              <p className="text-xs text-brand-600 font-semibold uppercase tracking-wider">
                Order Total
              </p>
              <p className="text-xs text-brand-500 mt-0.5">
                {items.filter((i) => i.productId).length} item(s)
              </p>
            </div>
            <span className="font-display font-bold text-brand-700 text-3xl">{fmt(total)}</span>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pb-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium
                         text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={placing || loadingProds}
              className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white
                         text-sm font-semibold transition shadow-lg shadow-brand-200
                         disabled:opacity-60 flex items-center justify-center gap-2">
              {placing
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Placing...</>
                : <><ShoppingCart size={15} /> Place Order</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const Orders = () => {
  const [orders, setOrders]         = useState([]);
  const [filtered, setFiltered]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState("");
  const [statusFilter, setStatus]   = useState("all");
  const [viewOrder, setViewOrder]   = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const fetchOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const res = await orderAPI.getAll();
      setOrders(res.data.data ?? []);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Filter
  useEffect(() => {
    let list = [...orders];
    if (search) list = list.filter((o) =>
      (o.customerName ?? "Walk-in").toLowerCase().includes(search.toLowerCase()) ||
      String(o.id).includes(search)
    );
    if (statusFilter !== "all") list = list.filter((o) => o.status === statusFilter);
    setFiltered(list);
  }, [orders, search, statusFilter]);

  // Stats
  const totalRevenue   = orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((s, o) => s + (o.totalAmount ?? 0), 0);
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
  const cancelledCount = orders.filter((o) => o.status === "CANCELLED").length;

  if (loading) {
    return (
      <Layout>
        <div className="p-8 space-y-6">
          <div className="h-9 w-36 bg-gray-200 rounded-xl animate-pulse" />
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
            <h1 className="font-display text-3xl font-bold text-gray-900">Orders</h1>
            <p className="text-gray-400 text-sm mt-1">{orders.length} total orders</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchOrders(true)} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border
                         border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition
                         shadow-sm disabled:opacity-60"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700
                         text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-brand-200"
            >
              <Plus size={16} /> New Order
            </button>
          </div>
        </div>

        {/* ── Summary Cards ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            {
              label: "Total Revenue",
              value: fmt(totalRevenue),
              icon: IndianRupee,
              bg: "bg-brand-50", iconBg: "bg-brand-100 text-brand-600", val: "text-brand-700",
              delay: 0,
            },
            {
              label: "Completed Orders",
              value: completedCount,
              icon: CheckCircle2,
              bg: "bg-blue-50", iconBg: "bg-blue-100 text-blue-600", val: "text-blue-700",
              delay: 100,
            },
            {
              label: "Cancelled Orders",
              value: cancelledCount,
              icon: XCircle,
              bg: "bg-red-50", iconBg: "bg-red-100 text-red-500", val: "text-red-600",
              delay: 200,
            },
          ].map(({ label, value, icon: Icon, bg, iconBg, val, delay }) => (
            <div key={label}
              className={`${bg} rounded-2xl p-5 border border-white shadow-sm
                          flex items-center gap-4 animate-fade-up opacity-0-init`}
              style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                <Icon size={22} />
              </div>
              <div>
                <p className={`text-2xl font-display font-bold ${val}`}>{value}</p>
                <p className="text-gray-500 text-sm">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Orders Table ────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden
                        animate-fade-up opacity-0-init"
             style={{ animationDelay: "300ms", animationFillMode: "forwards" }}>

          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3 px-6 py-4 border-b border-gray-100">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by customer or order ID..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-gray-50
                           text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition"
              />
            </div>
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              {["all", "COMPLETED", "CANCELLED"].map((s) => (
                <button key={s}
                  onClick={() => setStatus(s)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition capitalize
                    ${statusFilter === s
                      ? "bg-white text-gray-800 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {s === "all" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <ShoppingCart size={44} className="mb-3 opacity-30" />
              <p className="font-semibold text-gray-600 text-sm">No orders found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-gray-400
                                  bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-semibold">Order ID</th>
                    <th className="text-left px-4 py-3 font-semibold">Customer</th>
                    <th className="text-center px-4 py-3 font-semibold">Items</th>
                    <th className="text-right px-4 py-3 font-semibold">Total</th>
                    <th className="text-center px-4 py-3 font-semibold">Status</th>
                    <th className="text-left px-4 py-3 font-semibold">Date</th>
                    <th className="text-center px-4 py-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((order) => {
                    const s = STATUS_STYLE[order.status] ?? STATUS_STYLE.COMPLETED;
                    return (
                      <tr key={order.id}
                        className="hover:bg-gray-50/70 transition">
                        {/* ID */}
                        <td className="px-6 py-4">
                          <span className="font-mono font-bold text-gray-700 bg-gray-100
                                           px-2.5 py-1 rounded-lg text-xs">
                            #{order.id}
                          </span>
                        </td>

                        {/* Customer */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 bg-brand-50 rounded-lg flex items-center justify-center shrink-0">
                              <User size={13} className="text-brand-500" />
                            </div>
                            <span className="font-medium text-gray-800 truncate max-w-[140px]">
                              {order.customerName || "Walk-in Customer"}
                            </span>
                          </div>
                        </td>

                        {/* Items count */}
                        <td className="px-4 py-4 text-center text-gray-500">
                          {order.items?.length ?? 0} item{(order.items?.length ?? 0) !== 1 ? "s" : ""}
                        </td>

                        {/* Total */}
                        <td className="px-4 py-4 text-right">
                          <span className="font-display font-bold text-gray-900">
                            {fmt(order.totalAmount)}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-4 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                            rounded-full text-xs font-bold ${s.bg}`}>
                            <s.icon size={11} />
                            {order.status.charAt(0) + order.status.slice(1).toLowerCase()}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="px-4 py-4 text-gray-400 text-xs whitespace-nowrap">
                          {fmtDate(order.createdAt)}
                        </td>

                        {/* View */}
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => setViewOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                                       bg-gray-100 hover:bg-brand-50 hover:text-brand-600
                                       text-gray-600 text-xs font-medium transition"
                          >
                            <Eye size={12} /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400 text-right">
              {filtered.length} of {orders.length} orders
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showCreate && (
        <CreateOrderModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); fetchOrders(true); }}
        />
      )}
      {viewOrder && (
        <OrderDetailModal
          order={viewOrder}
          onClose={() => setViewOrder(null)}
          onCancelled={() => { setViewOrder(null); fetchOrders(true); }}
        />
      )}
    </Layout>
  );
};

export default Orders;
