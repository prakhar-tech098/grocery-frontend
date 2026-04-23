import { useEffect, useState, useCallback } from "react";
import Layout from "../components/Layout";
import { productAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
  Plus, Search, Pencil, Trash2, X, Package,
  Tag, IndianRupee, Layers, Image, FileText,
  AlertCircle, ChevronDown,
} from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(n ?? 0);

const CATEGORIES = [
  "Fruits & Vegetables", "Dairy & Eggs", "Grains & Pulses",
  "Snacks & Beverages", "Spices & Condiments", "Bakery",
  "Meat & Seafood", "Frozen Foods", "Personal Care", "Other",
];

const EMPTY_FORM = {
  name: "", price: "", category: "", imageUrl: "",
  description: "", stockQuantity: "",
};

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️  Field is defined HERE at module level — NOT inside ProductModal.
//     Defining it inside would cause React to remount it on every keystroke,
//     which loses input focus after each letter typed.
// ─────────────────────────────────────────────────────────────────────────────
const Field = ({ label, name, type = "text", icon: Icon, placeholder, form, errors, onChange }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
      {label}
    </label>
    <div className="relative">
      {Icon && (
        <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      )}
      <input
        type={type}
        name={name}
        value={form[name] ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full ${Icon ? "pl-10" : "pl-4"} pr-4 py-2.5 rounded-xl border text-sm
                    focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent transition
                    ${errors[name] ? "border-red-400 bg-red-50" : "border-gray-200 bg-gray-50"}`}
      />
    </div>
    {errors[name] && (
      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
        <AlertCircle size={11} /> {errors[name]}
      </p>
    )}
  </div>
);

// ─── Product Form Modal ───────────────────────────────────────────────────────
const ProductModal = ({ product, onClose, onSaved }) => {
  const isEdit          = !!product?.id;
  const [form, setForm] = useState(product ?? EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name?.trim())             e.name          = "Product name is required";
    if (!form.price || form.price <= 0) e.price         = "Valid price is required";
    if (form.stockQuantity === "" || form.stockQuantity === undefined)
                                        e.stockQuantity = "Stock quantity is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        price:         parseFloat(form.price),
        stockQuantity: parseInt(form.stockQuantity, 10),
      };
      if (isEdit) {
        await productAPI.update(product.id, payload);
        toast.success("Product updated!");
      } else {
        await productAPI.create(payload);
        toast.success("Product created!");
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto
                      animate-fade-up" style={{ animationFillMode: "forwards" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
          <div>
            <h2 className="font-display font-bold text-gray-900 text-xl">
              {isEdit ? "Edit Product" : "Add New Product"}
            </h2>
            <p className="text-gray-400 text-xs mt-0.5">
              {isEdit ? "Update product details" : "Fill in the details below"}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100
                       hover:bg-gray-200 text-gray-500 transition">
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-4">

          {/* Name */}
          <Field
            label="Product Name" name="name" icon={Package}
            placeholder="e.g. Basmati Rice 5kg"
            form={form} errors={errors} onChange={handleChange}
          />

          {/* Price + Stock */}
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Price (₹)" name="price" type="number" icon={IndianRupee}
              placeholder="0.00"
              form={form} errors={errors} onChange={handleChange}
            />
            <Field
              label="Stock Qty" name="stockQuantity" type="number" icon={Layers}
              placeholder="0"
              form={form} errors={errors} onChange={handleChange}
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Category
            </label>
            <div className="relative">
              <Tag size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <select
                name="category"
                value={form.category ?? ""}
                onChange={handleChange}
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm appearance-none focus:outline-none focus:ring-2
                           focus:ring-brand-400 focus:border-transparent transition"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Image URL */}
          <Field
            label="Image URL (optional)" name="imageUrl" icon={Image}
            placeholder="https://..."
            form={form} errors={errors} onChange={handleChange}
          />

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Description (optional)
            </label>
            <div className="relative">
              <FileText size={15} className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" />
              <textarea
                name="description"
                value={form.description ?? ""}
                onChange={handleChange}
                rows={3}
                placeholder="Short product description..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                           text-sm resize-none focus:outline-none focus:ring-2
                           focus:ring-brand-400 focus:border-transparent transition"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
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
                : isEdit ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
const DeleteModal = ({ product, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    try {
      await productAPI.delete(product.id);
      toast.success("Product deleted");
      onDeleted();
    } catch {
      toast.error("Failed to delete product");
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7 animate-fade-up"
           style={{ animationFillMode: "forwards" }}>
        <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mb-5">
          <Trash2 size={24} className="text-red-500" />
        </div>
        <h2 className="font-display font-bold text-gray-900 text-xl mb-1">Delete Product?</h2>
        <p className="text-gray-500 text-sm mb-6">
          <span className="font-semibold text-gray-700">{product.name}</span> will be permanently
          removed. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium
                       text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={confirm} disabled={deleting}
            className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white
                       text-sm font-semibold transition disabled:opacity-60
                       flex items-center justify-center gap-2">
            {deleting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Deleting...</>
              : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Product Card ─────────────────────────────────────────────────────────────
const ProductCard = ({ product, isAdmin, onEdit, onDelete, delay }) => (
  <div
    className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md
                transition-all duration-200 overflow-hidden group
                animate-fade-up opacity-0-init"
    style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
  >
    <div className="h-44 bg-gradient-to-br from-brand-50 to-brand-100 relative overflow-hidden">
      {product.imageUrl ? (
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => { e.target.style.display = "none"; }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Package size={48} className="text-brand-300" />
        </div>
      )}
      {product.lowStock && (
        <span className="absolute top-3 left-3 text-xs bg-red-500 text-white
                          font-bold px-2.5 py-1 rounded-full shadow">
          Low Stock
        </span>
      )}
      {isAdmin && (
        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition">
          <button onClick={() => onEdit(product)}
            className="w-8 h-8 bg-white rounded-xl shadow flex items-center justify-center
                       text-gray-600 hover:text-brand-600 transition">
            <Pencil size={14} />
          </button>
          <button onClick={() => onDelete(product)}
            className="w-8 h-8 bg-white rounded-xl shadow flex items-center justify-center
                       text-gray-600 hover:text-red-500 transition">
            <Trash2 size={14} />
          </button>
        </div>
      )}
    </div>
    <div className="p-4">
      {product.category && (
        <span className="text-xs text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full font-medium">
          {product.category}
        </span>
      )}
      <h3 className="font-semibold text-gray-900 mt-2 text-sm leading-snug line-clamp-2">
        {product.name}
      </h3>
      {product.description && (
        <p className="text-xs text-gray-400 mt-1 line-clamp-1">{product.description}</p>
      )}
      <div className="flex items-center justify-between mt-3">
        <span className="font-display font-bold text-brand-700 text-lg">{fmt(product.price)}</span>
        <span className={`text-xs font-semibold px-2 py-1 rounded-lg
          ${product.stockQuantity <= 0
            ? "bg-red-100 text-red-600"
            : product.lowStock
              ? "bg-amber-100 text-amber-700"
              : "bg-brand-100 text-brand-700"
          }`}>
          {product.stockQuantity <= 0 ? "Out of Stock" : `${product.stockQuantity} in stock`}
        </span>
      </div>
    </div>
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
const Products = () => {
  const { isAdmin }                 = useAuth();
  const [products, setProducts]     = useState([]);
  const [filtered, setFiltered]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [category, setCategory]     = useState("");
  const [editProduct, setEdit]      = useState(null);
  const [deleteProduct, setDelete]  = useState(null);
  const [showAdd, setShowAdd]       = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productAPI.getAll();
      setProducts(res.data.data ?? []);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    let list = [...products];
    if (search)   list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (category) list = list.filter((p) => p.category === category);
    setFiltered(list);
  }, [products, search, category]);

  const onSaved   = () => { setShowAdd(false); setEdit(null); fetchProducts(); };
  const onDeleted = () => { setDelete(null); fetchProducts(); };

  if (loading) {
    return (
      <Layout>
        <div className="p-8 space-y-6">
          <div className="h-9 w-40 bg-gray-200 rounded-xl animate-pulse" />
          <div className="flex gap-3">
            <div className="h-11 flex-1 bg-gray-200 rounded-xl animate-pulse" />
            <div className="h-11 w-44 bg-gray-200 rounded-xl animate-pulse" />
            <div className="h-11 w-36 bg-gray-200 rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">Products</h1>
            <p className="text-gray-400 text-sm mt-1">{products.length} items in catalogue</p>
          </div>
          {isAdmin() && (
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700
                         text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-brand-200"
            >
              <Plus size={16} /> Add Product
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white
                         text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition shadow-sm"
            />
          </div>
          <div className="relative">
            <Tag size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="pl-10 pr-9 py-2.5 rounded-xl border border-gray-200 bg-white text-sm
                         appearance-none focus:outline-none focus:ring-2 focus:ring-brand-400
                         transition shadow-sm min-w-[180px]"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {(search || category) && (
            <button
              onClick={() => { setSearch(""); setCategory(""); }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200
                         bg-white text-sm text-gray-500 hover:text-gray-700 transition shadow-sm"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <Package size={52} className="mb-4 opacity-30" />
            <p className="font-semibold text-gray-600">No products found</p>
            <p className="text-sm mt-1">
              {search || category ? "Try clearing your filters" : "Add your first product to get started"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                isAdmin={isAdmin()}
                onEdit={setEdit}
                onDelete={setDelete}
                delay={i * 50}
              />
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <p className="text-center text-xs text-gray-400 pb-4">
            Showing {filtered.length} of {products.length} products
          </p>
        )}
      </div>

      {/* Modals */}
      {(showAdd || editProduct) && (
        <ProductModal
          product={editProduct}
          onClose={() => { setShowAdd(false); setEdit(null); }}
          onSaved={onSaved}
        />
      )}
      {deleteProduct && (
        <DeleteModal
          product={deleteProduct}
          onClose={() => setDelete(null)}
          onDeleted={onDeleted}
        />
      )}
    </Layout>
  );
};

export default Products;
