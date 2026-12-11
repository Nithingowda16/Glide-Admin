import React from 'react'
import { cn } from '../../lib/utils'
import { Plane, Siren, MapPin, Package } from 'lucide-react'
import type { ServiceType } from '../../types'

const iconMap = { Plane, Siren, MapPin, Package }

const serviceTypeConfig: Record<
  ServiceType,
  { label: string; color: string; bg: string; icon: keyof typeof iconMap }
> = {
  RAC: {
    label: 'RAC Cabs',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    icon: 'Plane',
  },
  ETS: {
    label: 'ETS (Employee Shift)',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    icon: 'MapPin',
  },
  EMERGENCY: {
    label: 'Emergency Cab',
    color: 'text-rose-600',
    bg: 'bg-rose-50',
    icon: 'Siren',
  },
  OUTSTATION: {
    label: 'Outstation',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    icon: 'MapPin',
  },
  PACKAGE: {
    label: 'Package',
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    icon: 'Package',
  },
}

interface ServiceCardProps {
  service: ServiceType
  selected?: boolean
  onClick?: () => void
}

export const ServiceCard: React.FC<ServiceCardProps> = ({ service, selected, onClick }) => {
  const config = serviceTypeConfig[service]
  const Icon = iconMap[config.icon]

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-3 p-6 rounded-xl border-2 transition-all duration-200 w-full',
        'hover:shadow-md hover:-translate-y-0.5',
        config.bg,
        selected
          ? `border-current shadow-lg scale-105 ring-2 ring-offset-2 ${config.color.replace('text-', 'ring-')}`
          : 'border-transparent hover:border-current'
      )}
    >
      <div
        className={cn(
          'w-16 h-16 rounded-2xl flex items-center justify-center',
          selected ? 'bg-white shadow-md' : 'bg-white/70'
        )}
      >
        <Icon className={cn('w-8 h-8', config.color)} />
      </div>
      <div className="text-center">
        <p className={cn('font-semibold text-sm', config.color)}>{config.label}</p>
        <p className="text-xs text-slate-500 mt-0.5">{getServiceDescription(service)}</p>
      </div>
    </button>
  )
}

function getServiceDescription(service: ServiceType): string {
  const descs: Record<ServiceType, string> = {
    RAC: 'BLR Airport Pickup & Drop',
    ETS: 'Corporate employee shift transport',
    EMERGENCY: 'Urgent priority cab dispatch',
    OUTSTATION: 'Inter-city travel',
    PACKAGE: 'Multi-stop package',
  }
  return descs[service]
}
