/** Frontend-only static Transporters data. Structured for future backend API replacement. No backend. */

export type TransporterCategory = {
  id: string
  name: string
  slug: string
  image: string
  description?: string
}

export type Transporter = {
  id: string
  name: string
  address: string
  vehicleNumber: string
  phone: string
  image: string
  categorySlug: string
}

export const transporterCategories: TransporterCategory[] = [
  { id: 'e-rixa', name: 'E Rixa', slug: 'e-rixa', image: '/transporters/e-rixa.svg', description: 'Electric three-wheeler transport.' },
  { id: 'auto-rixa', name: 'Auto Rixa', slug: 'auto-rixa', image: '/transporters/auto-rixa.svg', description: 'Auto-rickshaw / three-wheeler transport.' },
  { id: 'tempo-rixa', name: 'Tempo Rixa', slug: 'tempo-rixa', image: '/transporters/tempo-rixa.svg', description: 'Covered tempo goods carrier.' },
  { id: 'cargo', name: 'Cargo', slug: 'cargo', image: '/transporters/cargo.svg', description: 'Cargo van transport.' },
  { id: 'truck', name: 'Truck', slug: 'truck', image: '/transporters/truck.svg', description: 'Truck transport for larger loads.' },
]

/**
 * Sample transporter records. PLACEHOLDER data — clearly identified; no invented real identities/phones/registration.
 * `categorySlug` matches `transporterCategories[].slug`. Categories with no records show an empty state.
 */
export const transporters: Transporter[] = [
  { id: 'auto-rixa-sample-1', name: 'Sample Transporter 1', address: 'Sample address — replace with real address', vehicleNumber: 'SAMPLE-0001', phone: '0000000000', image: '/transporters/transporter.svg', categorySlug: 'auto-rixa' },
  { id: 'auto-rixa-sample-2', name: 'Sample Transporter 2', address: 'Sample address — replace with real address', vehicleNumber: 'SAMPLE-0002', phone: '0000000000', image: '/transporters/transporter.svg', categorySlug: 'auto-rixa' },
]

export function getTransporterCategory(slug: string): TransporterCategory | undefined {
  return transporterCategories.find((category) => category.slug === slug)
}

export function getTransportersByCategory(categorySlug: string): Transporter[] {
  return transporters.filter((transporter) => transporter.categorySlug === categorySlug)
}
