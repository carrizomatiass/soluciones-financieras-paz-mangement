import { cn } from "@/lib/utils"

interface MetricCardProps {
  label: string
  value: string | number
  sub?: string
  variant?: "default" | "accent" | "success" | "danger" | "warning"
}

const variants = {
  default: "text-slate-900",
  accent: "text-blue-600",
  success: "text-emerald-600",
  danger: "text-red-600",
  warning: "text-amber-600",
}

export default function MetricCard({ label, value, sub, variant = "default" }: MetricCardProps) {
  const strLen = String(value).length
  const sizeClass = strLen > 9 ? "text-xl" : strLen > 5 ? "text-2xl" : "text-3xl"
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 leading-tight">{label}</p>
      <p className={cn("font-bold tabular-nums leading-none", sizeClass, variants[variant])}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400 mt-2">{sub}</p>}
    </div>
  )
}
