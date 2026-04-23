import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { ShoppingCart, Eye, EyeOff, Leaf } from "lucide-react";

const Login = () => {
  const navigate              = useNavigate();
  const { login }             = useAuth();
  const [form, setForm]       = useState({ username: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) {
      toast.error("Please fill in both fields");
      return;
    }
    setLoading(true);
    try {
      await login(form.username, form.password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid username or password";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex font-body">

      {/* ── Left Panel — Brand ───────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-brand-800 flex-col justify-between p-14 overflow-hidden">

        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 80%, #4ade80 0%, transparent 50%),
                              radial-gradient(circle at 80% 20%, #16a34a 0%, transparent 50%)`,
          }}
        />
        {/* Decorative circles */}
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-brand-700 opacity-40" />
        <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-brand-600 opacity-30" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-400 rounded-xl flex items-center justify-center">
            <Leaf size={20} className="text-brand-900" />
          </div>
          <span className="font-display text-white text-xl font-bold tracking-wide">
            FreshMart
          </span>
        </div>

        {/* Center copy */}
        <div className="relative">
          <h1 className="font-display text-white text-5xl font-bold leading-tight mb-6">
            Manage your<br />
            <span className="text-brand-300">grocery store</span><br />
            with ease.
          </h1>
          <p className="text-brand-200 text-lg leading-relaxed max-w-sm">
            Track inventory, process orders, monitor sales — all from one clean dashboard.
          </p>

          {/* Stats row */}
          <div className="mt-12 flex gap-10">
            {[["Products", "Tracked"], ["Orders", "Processed"], ["Stock", "Monitored"]].map(([n, l]) => (
              <div key={n}>
                <p className="text-brand-300 text-xs uppercase tracking-widest">{l}</p>
                <p className="text-white font-display text-2xl font-bold mt-1">{n}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom tag */}
        <p className="relative text-brand-400 text-sm">
          © 2024 FreshMart · Grocery Management System
        </p>
      </div>

      {/* ── Right Panel — Login Form ─────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-10">
            <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center">
              <Leaf size={18} className="text-white" />
            </div>
            <span className="font-display text-brand-800 text-xl font-bold">FreshMart</span>
          </div>

          {/* Card */}
          <div
            className="bg-white rounded-3xl shadow-xl shadow-gray-200/80 p-10
                        animate-fade-up opacity-0-init"
            style={{ animationFillMode: "forwards" }}
          >
            {/* Header */}
            <div className="mb-8">
              <div className="w-12 h-12 bg-brand-50 rounded-2xl flex items-center justify-center mb-5">
                <ShoppingCart size={22} className="text-brand-600" />
              </div>
              <h2 className="font-display text-gray-900 text-3xl font-bold">Welcome back</h2>
              <p className="text-gray-500 mt-2 text-sm">Sign in to your store account</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Username */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="e.g. admin"
                  autoComplete="username"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50
                             text-gray-900 placeholder-gray-400 text-sm
                             focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent
                             transition duration-200"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 bg-gray-50
                               text-gray-900 placeholder-gray-400 text-sm
                               focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent
                               transition duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400
                               hover:text-gray-600 transition"
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700
                           text-white font-semibold text-sm tracking-wide
                           transition duration-200 flex items-center justify-center gap-2
                           disabled:opacity-60 disabled:cursor-not-allowed
                           shadow-lg shadow-brand-200 hover:shadow-brand-300 mt-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>

            {/* Default credentials hint */}
            <div className="mt-6 p-4 bg-brand-50 rounded-xl border border-brand-100">
              <p className="text-xs text-brand-700 font-medium mb-1">Default credentials</p>
              <p className="text-xs text-brand-600">
                Admin → <span className="font-mono font-semibold">admin / admin123</span>
              </p>
              <p className="text-xs text-brand-600 mt-0.5">
                Staff &nbsp;→ <span className="font-mono font-semibold">staff / staff123</span>
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            FreshMart Grocery Management · v1.0
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
