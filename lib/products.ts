export type Variant = {
  id: string;
  label: string;
};

export type Product = {
  id: string;
  name: string;
  category: "Coffee" | "Non-Coffee";
  variants: Variant[];
  /** Price in Indonesian Rupiah. */
  price: number;
  image?: string;
};

const H = { id: "hot", label: "Hot" };
const I = { id: "ice", label: "Ice" };

export const PRODUCTS: Product[] = [
  { id: "espresso", name: "Espresso", category: "Coffee", variants: [], price: 22000, image: "/images/menu/espresso.png" },
  { id: "americano", name: "Americano", category: "Coffee", variants: [I, H], price: 25000, image: "/images/menu/americano.png" },
  { id: "flat-white", name: "Flat White", category: "Coffee", variants: [I, H], price: 30000, image: "/images/menu/flat_white.png" },
  { id: "coffee-latte", name: "Coffee Latte", category: "Coffee", variants: [I, H], price: 32000, image: "/images/menu/coffee_latte.png" },
  { id: "vanilla-latte", name: "Vanilla Latte", category: "Coffee", variants: [I, H], price: 36000, image: "/images/menu/vanilla_latte.png" },
  { id: "caramel-macchiato", name: "Caramel Macchiato", category: "Coffee", variants: [I, H], price: 38000, image: "/images/menu/caramel_machiato.png" },
  { id: "mont-blanc", name: "Mont Blanc", category: "Coffee", variants: [], price: 42000, image: "/images/menu/mont_blanc.png" },
  { id: "matcha-latte", name: "Matcha Latte", category: "Non-Coffee", variants: [I, H], price: 35000, image: "/images/menu/matcha_latte.png" },
  { id: "chocolate", name: "Chocolate", category: "Non-Coffee", variants: [I, H], price: 33000, image: "/images/menu/chocolate.png" },
  { id: "tea", name: "Tea", category: "Non-Coffee", variants: [I, H], price: 18000, image: "/images/menu/tea.png" },
  { id: "lemon-tea", name: "Lemon Tea", category: "Non-Coffee", variants: [I, H], price: 20000, image: "/images/menu/lemon_tea.png" },
  { id: "mineral-water", name: "Mineral Water", category: "Non-Coffee", variants: [], price: 8000, image: "/images/menu/img_mineral_water.png" },
];

export function cartLineKey(productId: string, variantId?: string): string {
  return variantId ? `${productId}:${variantId}` : productId;
}
