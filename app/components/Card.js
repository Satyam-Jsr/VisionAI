export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.12)] backdrop-blur-xl ${className}`}>
      {children}
    </div>
  )
}
