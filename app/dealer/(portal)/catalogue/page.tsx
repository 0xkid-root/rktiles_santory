import { redirect } from "next/navigation";

export const metadata = {
  title: "Browse Catalogue | RK Tiles & Sanitary",
  description: "Browse RK Tiles surfaces in the existing public catalogue.",
};

/**
 * No separate dummy Dealer catalogue. Dealers browse the EXISTING public product catalogue
 * (categories + products + product details + backend cart). `/dealer/catalogue` redirects to `/products`.
 */
export default function DealerCataloguePage() {
  redirect("/products");
}
