import { Lock, X, Check, Minus, Zap } from 'lucide-react'

interface UpgradeModalProps {
  feature: string
  requiredPlan: 'pro' | 'business'
  onClose: () => void
}

const ROWS = [
  { label: 'Tareas activas',       free: '15 máx',  pro: 'Ilimitadas', business: 'Ilimitadas' },
  { label: 'Tareas recurrentes',   free: false,      pro: true,         business: true },
  { label: 'Contactos',            free: false,      pro: true,         business: true },
  { label: 'Métricas',             free: false,      pro: true,         business: true },
  { label: 'Sprints / Scrum',      free: false,      pro: true,         business: true },
  { label: 'Envío de evidencia',   free: false,      pro: true,         business: true },
  { label: 'Equipos',              free: false,      pro: false,        business: true },
  { label: 'Roles del equipo',     free: false,      pro: false,        business: true },
]

function Cell({ value, highlight }: { value: boolean | string; highlight?: boolean }) {
  if (value === true)  return <Check size={16} className={highlight ? 'text-yellow-400 mx-auto' : 'text-neutral-400 mx-auto'} />
  if (value === false) return <Minus size={14} className="text-neutral-700 mx-auto" />
  return <span className={`text-xs font-medium ${highlight ? 'text-yellow-400' : 'text-neutral-400'}`}>{value}</span>
}

export default function UpgradeModal({ feature, requiredPlan, onClose }: UpgradeModalProps) {
  const isPro = requiredPlan === 'pro'
  const planLabel = isPro ? 'Pro ⚡' : 'Business'

  const handleContact = () => {
    window.open(`https://wa.me/573228438554?text=Hola, quiero mejorar mi plan de Tazk a ${planLabel}`, '_blank')
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-700 rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-neutral-800">
          <button onClick={onClose} className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors">
            <X size={18} />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Lock size={16} className="text-neutral-400" />
            <p className="text-xs text-neutral-400 uppercase tracking-wider">Función bloqueada</p>
          </div>
          <h2 className="text-white font-bold text-base">
            <span className="text-neutral-400 font-normal">"{feature}"</span>{' '}requiere el plan{' '}
            <span className={isPro ? 'text-yellow-400' : 'text-blue-400'}>{planLabel}</span>
          </h2>
        </div>

        {/* Tabla comparativa */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-800">
                <th className="text-left px-4 py-3 text-neutral-500 font-medium text-xs uppercase tracking-wider w-[45%]">Función</th>
                <th className="px-3 py-3 text-center w-[18%]">
                  <span className="text-xs text-neutral-500 font-medium">Free</span>
                </th>
                <th className={`px-3 py-3 text-center w-[18%] ${!isPro ? 'opacity-40' : ''}`}>
                  <span className={`text-xs font-bold ${isPro ? 'text-yellow-400' : 'text-neutral-400'}`}>
                    Pro ⚡
                  </span>
                  {isPro && <div className="mt-0.5 h-0.5 w-full bg-yellow-400/50 rounded-full" />}
                </th>
                <th className={`px-3 py-3 text-center w-[18%] ${isPro ? 'opacity-40' : ''}`}>
                  <span className={`text-xs font-bold ${!isPro ? 'text-blue-400' : 'text-neutral-400'}`}>
                    Business
                  </span>
                  {!isPro && <div className="mt-0.5 h-0.5 w-full bg-blue-400/50 rounded-full" />}
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, i) => (
                <tr key={row.label} className={`border-b border-neutral-800/50 ${i % 2 === 0 ? 'bg-neutral-800/20' : ''}`}>
                  <td className="px-4 py-2.5 text-neutral-300 text-xs">{row.label}</td>
                  <td className="px-3 py-2.5 text-center"><Cell value={row.free} /></td>
                  <td className={`px-3 py-2.5 text-center ${isPro ? 'bg-yellow-400/5' : 'opacity-40'}`}>
                    <Cell value={row.pro} highlight={isPro} />
                  </td>
                  <td className={`px-3 py-2.5 text-center ${!isPro ? 'bg-blue-400/5' : 'opacity-40'}`}>
                    <Cell value={row.business} highlight={!isPro} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 flex flex-col gap-2">
          <button
            onClick={handleContact}
            className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
              isPro
                ? 'bg-yellow-400 hover:bg-yellow-300 text-black'
                : 'bg-blue-500 hover:bg-blue-400 text-white'
            }`}
          >
            <Zap size={15} />
            Mejorar a {planLabel}
          </button>
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl text-sm text-neutral-500 hover:text-white transition-colors"
          >
            Ahora no
          </button>
        </div>
      </div>
    </div>
  )
}
