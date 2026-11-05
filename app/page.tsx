import { PRODUCTS } from "@/lib/products";
import { ProductCard } from "@/components/product-card";
import { BeanIcon, ClockIcon, SteamIcon } from "@/components/icons";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
      {/* Cozy intro band — keeps the shop immediately visible below */}
      <section className="relative mt-6 overflow-hidden rounded-[2rem] border border-espresso-200/70 bg-gradient-to-br from-cream-100 via-cream-50 to-espresso-200/50 px-6 py-10 sm:px-10 sm:py-12">
        <SteamIcon className="absolute top-6 right-8 h-10 w-10 text-espresso-300/50" />
        <BeanIcon className="absolute right-24 bottom-6 h-8 w-8 text-espresso-300/40" />
        <p className="section-kicker">Brewed fresh daily</p>
        <h1 className="mt-2 max-w-md font-display text-4xl font-semibold tracking-tight text-espresso-900 sm:text-5xl">
          Good coffee, <span className="text-caramel-600">made cozy.</span>
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          Pick your favorite brew, choose ice or hot, and we will have it ready
          for pickup or delivery.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-espresso-200/80 bg-white/70 px-4 py-2 text-xs font-semibold text-espresso-800">
          <ClockIcon className="h-4 w-4 text-caramel-600" />
          Open 09:00 – 21:00
        </div>
      </section>

      <div className="mb-6 mt-10 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold text-espresso-900">
          Our Menu
        </h2>
        <p className="text-xs font-medium text-muted-foreground">
          {PRODUCTS.length} drinks on the menu
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </main>
  );
}
