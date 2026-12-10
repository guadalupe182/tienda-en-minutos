export type StyleId = "moderno" | "rustico" | "minimalista";
export type CategoryId = "cafe" | "ropa" | "skincare" | "papeleria" | "generico";

export const STYLE_LABELS: Record<StyleId, string> = {
  moderno: "Moderno",
  rustico: "Rústico",
  minimalista: "Minimalista",
};

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  cafe: "Café",
  ropa: "Ropa",
  skincare: "Skincare",
  papeleria: "Papelería",
  generico: "General",
};

export interface Brief {
  raw: string;
  negocio: string;
  categoria: CategoryId;
  numProductos: number;
  publico: string;
  envios: string;
  lugar?: string;
  palabrasClave: string[];
}

export interface Product {
  sku: string;
  nombre: string;
  descripcion: string;
  precio: number; // MXN
  stock: number;
  etiquetas: string[];
  emoji: string;
}

export interface Palette {
  fondo: string;
  superficie: string;
  texto: string;
  marca: string;
  acento: string;
}

export interface StoreDesign {
  nombreTienda: string;
  eslogan: string;
  paleta: Palette;
  tipografia: "sans" | "serif";
  estilo: StyleId;
  textoPrincipal: string;
}

export interface Store {
  brief: Brief;
  productos: Product[];
  diseno: StoreDesign;
}

export interface CheckResult {
  id: string;
  nombre: string;
  ok: boolean;
  detalle: string;
  corregido?: string;
}

export interface CartItem {
  sku: string;
  nombre: string;
  precio: number;
  emoji: string;
  cantidad: number;
}

export interface Order {
  numero: string;
  fecha: string;
  nombre: string;
  email: string;
  direccion: string;
  ciudad: string;
  estado: string;
  cp: string;
  items: CartItem[];
  subtotal: number;
  envio: number;
  total: number;
}
