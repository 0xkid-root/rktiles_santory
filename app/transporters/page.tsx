import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { transporterCategories } from '@/lib/transporters'
import { TransporterCategoryCard } from '@/components/transporters/TransporterCategoryCard'

export const metadata: Metadata = {
  title: 'Transporters | RK Tiles & Sanitary',
  description: 'Browse transporter vehicle categories.',
}

/** Public `/transporters`. Reuses existing site header/footer via app layout; no duplicate. */
export default function TransportersPage() {
  return <main className="detail-page transporters-page">
    <header className="detail-header">
      <Link className="brand" href="/"><span className="brand-monogram">RK</span><span className="brand-name">TILES &amp; SANITARY</span></Link>
      <Link className="detail-back" href="/"><ArrowLeft size={15}/> Back to home</Link>
    </header>
    <section className="transporters-section section-pad">
      <div className="section-title"><p className="eyebrow">TRANSPORTERS</p><h1>Transporters</h1><p className="section-note">Choose a vehicle category to view transporters.</p></div>
      <div className="transporter-category-grid">
        {transporterCategories.map((category) => <TransporterCategoryCard key={category.id} category={category} />)}
      </div>
    </section>
  </main>
}
