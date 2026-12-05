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
 * Sample transporter records. PLACEHOLDER / dummy data — clearly identified; NO invented real identities,
 * phone numbers, vehicle registration numbers, addresses or photos. `categorySlug` matches
 * `transporterCategories[].slug`. Replace with real records / backend API data later.
 */
const sampleImage = '/transporters/transporter.svg'
const samplePhone = '0000000000'
const sampleAddress = 'Sample address — replace with real address'

export const transporters: Transporter[] = [
  // E Rixa
  { id: 'e-rixa-sample-1', name: 'E Rixa Sample 1', address: sampleAddress, vehicleNumber: 'SAMPLE-E-0001', phone: samplePhone, image: sampleImage, categorySlug: 'e-rixa' },
  { id: 'e-rixa-sample-2', name: 'E Rixa Sample 2', address: sampleAddress, vehicleNumber: 'SAMPLE-E-0002', phone: samplePhone, image: sampleImage, categorySlug: 'e-rixa' },
  // Auto Rixa
  { id: 'auto-rixa-sample-1', name: 'Auto Rixa Sample 1', address: sampleAddress, vehicleNumber: 'SAMPLE-A-0001', phone: samplePhone, image: sampleImage, categorySlug: 'auto-rixa' },
  { id: 'auto-rixa-sample-2', name: 'Auto Rixa Sample 2', address: sampleAddress, vehicleNumber: 'SAMPLE-A-0002', phone: samplePhone, image: sampleImage, categorySlug: 'auto-rixa' },
  // Tempo Rixa
  { id: 'tempo-rixa-sample-1', name: 'Tempo Rixa Sample 1', address: sampleAddress, vehicleNumber: 'SAMPLE-T-0001', phone: samplePhone, image: sampleImage, categorySlug: 'tempo-rixa' },
  { id: 'tempo-rixa-sample-2', name: 'Tempo Rixa Sample 2', address: sampleAddress, vehicleNumber: 'SAMPLE-T-0002', phone: samplePhone, image: sampleImage, categorySlug: 'tempo-rixa' },
  // Cargo
  { id: 'cargo-sample-1', name: 'Cargo Sample 1', address: sampleAddress, vehicleNumber: 'SAMPLE-C-0001', phone: samplePhone, image: sampleImage, categorySlug: 'cargo' },
  { id: 'cargo-sample-2', name: 'Cargo Sample 2', address: sampleAddress, vehicleNumber: 'SAMPLE-C-0002', phone: samplePhone, image: sampleImage, categorySlug: 'cargo' },
  // Truck
  { id: 'truck-sample-1', name: 'Truck Sample 1', address: sampleAddress, vehicleNumber: 'SAMPLE-TK-0001', phone: samplePhone, image: sampleImage, categorySlug: 'truck' },
  { id: 'truck-sample-2', name: 'Truck Sample 2', address: sampleAddress, vehicleNumber: 'SAMPLE-TK-0002', phone: samplePhone, image: sampleImage, categorySlug: 'truck' },
]

export function getTransporterCategory(slug: string): TransporterCategory | undefined {
  return transporterCategories.find((category) => category.slug === slug)
}

export function getTransportersByCategory(categorySlug: string): Transporter[] {
  return transporters.filter((transporter) => transporter.categorySlug === categorySlug)
}
