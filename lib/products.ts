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
};

const H = { id: "hot", label: "Hot" };
const I = { id: "ice", label: "Ice" };

export const PRODUCTS: Product[] = [
  { id: "espresso", name: "Espresso", category: "Coffee", variants: [], price: 22000 },
  { id: "americano", name: "Americano", category: "Coffee", variants: [I, H], price: 25000 },
  { id: "flat-white", name: "Flat White", category: "Coffee", variants: [I, H], price: 30000 },
  { id: "coffee-latte", name: "Coffee Latte", category: "Coffee", variants: [I, H], price: 32000 },
  { id: "vanilla-latte", name: "Vanilla Latte", category: "Coffee", variants: [I, H], price: 36000 },
  { id: "caramel-macchiato", name: "Caramel Macchiato", category: "Coffee", variants: [I, H], price: 38000 },
  { id: "mont-blanc", name: "Mont Blanc", category: "Coffee", variants: [], price: 42000 },
  { id: "matcha-latte", name: "Matcha Latte", category: "Non-Coffee", variants: [I, H], price: 35000 },
  { id: "chocolate", name: "Chocolate", category: "Non-Coffee", variants: [I, H], price: 33000 },
  { id: "tea", name: "Tea", category: "Non-Coffee", variants: [I, H], price: 18000 },
  { id: "lemon-tea", name: "Lemon Tea", category: "Non-Coffee", variants: [I, H], price: 20000 },
  { id: "mineral-water", name: "Mineral Water", category: "Non-Coffee", variants: [], price: 8000 },
];

export function cartLineKey(productId: string, variantId?: string): string {
  return variantId ? `${productId}:${variantId}` : productId;
}
