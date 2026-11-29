import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { notFound } from 'next/navigation'
import { transporterCategories, getTransporterCategory, getTransportersByCategory } from '@/lib/transporters'
import { TransporterCard } from '@/components/transporters/TransporterCard'

export function generateStaticParams() {
  return transporterCategories.map((category) => ({ categorySlug: category.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ categorySlug: string }> }): Promise<Metadata> {
  const { categorySlug } = await params
  const category = getTransporterCategory(categorySlug)
  return category
    ? { title: `${category.name} Transporters | RK Tiles & Sanitary`, description: `${category.name} transporters.` }
    : { title: 'Transporters | RK Tiles & Sanitary' }
}

export default async function TransporterCategoryPage({ params }: { params: Promise<{ categorySlug: string }> }) {
  const { categorySlug } = await params
  const category = getTransporterCategory(categorySlug)
  if (!category) notFound()

  const list = getTransportersByCategory(category.slug)

  return <main className="detail-page transporters-page">
    <header className="detail-header">
      <Link className="brand" href="/"><span className="brand-monogram">RK</span><span className="brand-name">TILES &amp; SANITARY</span></Link>
      <Link className="detail-back" href="/transporters"><ArrowLeft size={15}/> All transporters</Link>
    </header>
    <section className="transporters-section section-pad">
      <div className="section-head">
        <div className="section-title"><p className="eyebrow">TRANSPORTERS</p><h1>{category.name} Transporters List</h1><p className="section-note">{category.description}</p></div>
        <Link className="text-link desktop-link" href="/transporters">All transporters <ArrowUpRight size={15}/></Link>
      </div>
      {list.length ? <div className="transporter-list">
        {list.map((transporter) => <TransporterCard key={transporter.id} transporter={transporter} />)}
      </div> : <div className="product-empty transporter-empty"><p>No transporters added for {category.name} yet.</p><span>Please check back later.</span></div>}
    </section>
  </main>
}
