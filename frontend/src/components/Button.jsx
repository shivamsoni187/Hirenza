import { Loader2 } from "lucide-react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon,
  iconPosition = "left",
  className = "",
  type = "button",
  onClick,
  ...props
}) {
  const baseStyles = "inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]";

  const variants = {
    primary: "bg-[#FBB72E] text-[#181818] border border-[#e0a426] shadow-md shadow-[#FBB72E]/25 hover:bg-[#e5a525] hover:shadow-lg hover:shadow-[#FBB72E]/35 focus:ring-[#011940]",
    secondary: "bg-[#011940] text-white border border-[#011940] shadow-sm shadow-[#011940]/20 hover:bg-[#072658] hover:shadow-md focus:ring-[#011940]",
    outline: "bg-transparent border border-[#011940]/30 text-[#011940] hover:bg-[#011940]/5 hover:border-[#011940] focus:ring-[#011940]",
    ghost: "bg-transparent text-[#181818] hover:bg-[#F5F7FB] hover:text-[#011940] focus:ring-slate-400",
    dark: "bg-[#181818] text-white border border-[#181818] hover:bg-[#2c2c2c] focus:ring-[#181818]",
    danger: "bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500 shadow-sm",
    success: "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500 shadow-sm",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5 gap-1.5",
    md: "text-sm px-4 py-2.5 gap-2",
    lg: "text-base px-6 py-3.5 gap-2.5",
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`
        ${baseStyles}
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin text-current" />}
      {!isLoading && Icon && iconPosition === "left" && <Icon className="w-4 h-4 shrink-0" />}
      <span>{children}</span>
      {!isLoading && Icon && iconPosition === "right" && <Icon className="w-4 h-4 shrink-0" />}
    </button>
  );
}

export default Button;
