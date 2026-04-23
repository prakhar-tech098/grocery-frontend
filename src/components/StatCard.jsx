const StatCard = ({ label, value, sub, icon: Icon, color, delay = 0 }) => {
  const colors = {
    green:  { bg: "bg-brand-50",  icon: "bg-brand-100  text-brand-600",  val: "text-brand-700"  },
    blue:   { bg: "bg-blue-50",   icon: "bg-blue-100   text-blue-600",   val: "text-blue-700"   },
    amber:  { bg: "bg-amber-50",  icon: "bg-amber-100  text-amber-600",  val: "text-amber-700"  },
    red:    { bg: "bg-red-50",    icon: "bg-red-100    text-red-600",    val: "text-red-700"    },
  };
  const c = colors[color] || colors.green;

  return (
    <div
      className={`${c.bg} rounded-2xl p-6 flex flex-col gap-4 border border-white
                  shadow-sm hover:shadow-md transition-shadow duration-200
                  animate-fade-up opacity-0-init`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      <div className="flex items-start justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.icon}`}>
          <Icon size={20} />
        </div>
        {sub && (
          <span className="text-xs text-gray-400 bg-white px-2.5 py-1 rounded-full border border-gray-100">
            {sub}
          </span>
        )}
      </div>
      <div>
        <p className={`text-3xl font-bold font-display ${c.val}`}>{value}</p>
        <p className="text-gray-500 text-sm mt-0.5">{label}</p>
      </div>
    </div>
  );
};

export default StatCard;
