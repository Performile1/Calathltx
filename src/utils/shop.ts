import { isMediaUrl } from './exerciseMedia';
export interface ProductImage {
  url: string;
  alt: string;
}
export interface Product {
  title: string;
  description: string;
  sku: string;
  category: string;
  priceMinor: number;
  currency: 'SEK' | 'USD' | 'EUR';
  status: 'draft' | 'published' | 'archived';
  fulfillment: 'stock' | 'pod';
  stock: number;
  leadTime: string;
  checkoutUrl: string;
  terms: string;
  images: ProductImage[];
  tags: string;
  seoTitle: string;
  seoDescription: string;
}
export interface SavedProduct extends Product {
  id: string;
  revision: number;
}
export const EMPTY_PRODUCT: Product = {
  title: '',
  description: '',
  sku: '',
  category: '',
  priceMinor: 0,
  currency: 'SEK',
  status: 'draft',
  fulfillment: 'stock',
  stock: 0,
  leadTime: '',
  checkoutUrl: '',
  terms: '',
  images: [],
  tags: '',
  seoTitle: '',
  seoDescription: '',
};
export function validateProduct(input: Product): Product {
  const result = { ...EMPTY_PRODUCT };
  for (const [key, max] of Object.entries({
    title: 180,
    description: 6000,
    sku: 80,
    category: 80,
    leadTime: 300,
    checkoutUrl: 2000,
    terms: 3000,
    tags: 500,
    seoTitle: 300,
    seoDescription: 500,
  })) {
    const value = input[key as keyof Product];
    if (typeof value !== 'string' || value.length > max)
      throw new Error(`Invalid product ${key}`);
    (result as unknown as Record<string, unknown>)[key] = value.trim();
  }
  if (!result.title) throw new Error('Product title is required');
  if (
    !['SEK', 'USD', 'EUR'].includes(input.currency) ||
    !['draft', 'published', 'archived'].includes(input.status) ||
    !['stock', 'pod'].includes(input.fulfillment)
  )
    throw new Error('Invalid product status, currency or fulfillment');
  if (
    !Number.isInteger(input.priceMinor) ||
    input.priceMinor < 0 ||
    input.priceMinor > 100000000 ||
    !Number.isInteger(input.stock) ||
    input.stock < 0 ||
    input.stock > 1000000
  )
    throw new Error('Price and stock must be valid non-negative amounts');
  if (result.checkoutUrl && !isMediaUrl(result.checkoutUrl))
    throw new Error('Checkout must be an HTTPS URL without credentials');
  if (!Array.isArray(input.images) || input.images.length > 6)
    throw new Error('Use at most six product images');
  result.images = input.images.map((image) => {
    if (
      !image ||
      typeof image.url !== 'string' ||
      !image.url.trim() ||
      !isMediaUrl(image.url.trim(), true) ||
      typeof image.alt !== 'string' ||
      image.alt.length > 300
    )
      throw new Error('Invalid product image or alt text');
    return { url: image.url.trim(), alt: image.alt.trim() };
  });
  Object.assign(result, {
    currency: input.currency,
    status: input.status,
    fulfillment: input.fulfillment,
    stock: input.stock,
    priceMinor: input.priceMinor,
  });
  if (
    result.status === 'published' &&
    (!result.description ||
      !result.images.length ||
      result.priceMinor <= 0 ||
      !result.terms ||
      !result.leadTime)
  )
    throw new Error(
      'Publishing requires description, image, positive price, fulfillment time and purchase/return terms'
    );
  return result;
}
export function readProduct(
  id: string,
  data: Record<string, unknown>
): SavedProduct | null {
  try {
    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(id) ||
      !Number.isInteger(data.revision) ||
      Number(data.revision) < 1
    )
      return null;
    return {
      ...validateProduct(data as unknown as Product),
      id,
      revision: Number(data.revision),
    };
  } catch {
    return null;
  }
}
export function productPurchasable(product: Product) {
  return (
    product.status === 'published' &&
    Boolean(product.checkoutUrl) &&
    isMediaUrl(product.checkoutUrl) &&
    (product.fulfillment === 'pod' || product.stock > 0)
  );
}
