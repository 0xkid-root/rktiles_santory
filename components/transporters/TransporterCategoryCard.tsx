import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { TransporterCategory } from '@/lib/transporters'

/** Vehicle category card: image + name + view button. Consistent sizing, subtle hover, responsive. */
export function TransporterCategoryCard({ category }: { category: TransporterCategory }) {
  return (
    <article className="transporter-category-card">
      <div className="transporter-category-image">
        <Image src={category.image} alt={`${category.name} transport`} fill sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw" />
      </div>
      <div className="transporter-category-body">
        <h3 className="transporter-category-name">{category.name}</h3>
        {category.description && <p className="transporter-category-desc">{category.description}</p>}
        <Link className="transporter-cta" href={`/transporters/${category.slug}`}>
          View {category.name} <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
