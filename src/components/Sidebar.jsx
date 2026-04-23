import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Leaf, LayoutDashboard, Package, Warehouse,
  ShoppingCart, LogOut, ChevronRight, BarChart2,
} from "lucide-react";

const navItems = [
  { to: "/dashboard",  icon: LayoutDashboard, label: "Dashboard"  },
  { to: "/analytics",  icon: BarChart2,        label: "Analytics"  },
  { to: "/products",   icon: Package,          label: "Products"   },
  { to: "/inventory",  icon: Warehouse,        label: "Inventory"  },
  { to: "/orders",     icon: ShoppingCart,     label: "Orders"     },
];

const Sidebar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <aside className="w-64 min-h-screen bg-brand-900 flex flex-col font-body shrink-0">

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-7 border-b border-brand-800">
        <div className="w-9 h-9 bg-brand-400 rounded-xl flex items-center justify-center shrink-0">
          <Leaf size={18} className="text-brand-900" />
        </div>
        <div>
          <p className="font-display text-white font-bold text-lg leading-none">FreshMart</p>
          <p className="text-brand-400 text-xs mt-0.5">Store Manager</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 group
               ${isActive
                 ? "bg-brand-600 text-white shadow-lg shadow-brand-900/50"
                 : "text-brand-300 hover:bg-brand-800 hover:text-white"
               }`
            }
          >
            <Icon size={18} />
            {label}
            <ChevronRight
              size={14}
              className="ml-auto opacity-0 group-hover:opacity-60 transition"
            />
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="px-4 py-5 border-t border-brand-800">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-brand-800 mb-3">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold uppercase">
              {user?.username?.[0]}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">{user?.username}</p>
            <p className="text-brand-400 text-xs">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl
                     text-brand-400 hover:text-red-400 hover:bg-brand-800
                     text-sm transition-all duration-150"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
