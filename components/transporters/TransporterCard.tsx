'use client'

import Image from 'next/image'
import { MapPin, Phone, Truck } from 'lucide-react'
import type { Transporter } from '@/lib/transporters'

/** Transporter card: image one side, info other. Phone `tel:`. Missing-image safe. */
export function TransporterCard({ transporter }: { transporter: Transporter }) {
  return (
    <article className="transporter-card">
      <div className="transporter-card-image">
        <Image
          src={transporter.image?.trim() || '/transporters/transporter.svg'}
          alt={`${transporter.name} transporter`}
          fill
          sizes="(max-width: 700px) 100vw, 240px"
          onError={(event) => { event.currentTarget.src = '/transporters/transporter.svg' }}
        />
      </div>
      <div className="transporter-card-body">
        <h3 className="transporter-card-name">{transporter.name}</h3>
        <p className="transporter-card-row"><MapPin size={14} aria-hidden="true" /> <span>{transporter.address}</span></p>
        <p className="transporter-card-row"><Truck size={14} aria-hidden="true" /> <span>{transporter.vehicleNumber}</span></p>
        <a className="transporter-card-row transporter-phone" href={`tel:${transporter.phone.replace(/\s+/g, '')}`}><Phone size={14} aria-hidden="true" /> <span>{transporter.phone}</span></a>
      </div>
    </article>
  )
}

