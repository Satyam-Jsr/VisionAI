export function Input({ value, onChange, placeholder = '', type = 'text', className = '', ...props }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`rounded-xl border border-slate-300 bg-white/90 px-3 py-2.5 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 ${className}`}
      {...props}
    />
  )
}
