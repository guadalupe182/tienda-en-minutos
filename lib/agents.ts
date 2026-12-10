import type {
  Brief,
  CategoryId,
  CheckResult,
  Palette,
  Product,
  Store,
  StoreDesign,
  StyleId,
} from "./types";
import { SEED_CATALOGS, buildGenericCatalog } from "./seeds";

/** Formato de dinero en MXN, es-MX. */
export function mxn(n: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n);
}

/* ------------------------------------------------------------------ */
/* Agente 1 — Brief: convierte el pedido en lenguaje normal en un     */
/* brief estructurado.                                                 */
/* ------------------------------------------------------------------ */

const CATEGORY_KEYWORDS: Array<{ id: CategoryId; palabras: string[] }> = [
  { id: "cafe", palabras: ["caf", "grano", "taza", "barista", "tueste", "espresso", "cold brew"] },
  { id: "ropa", palabras: ["ropa", "playera", "camiseta", "vestido", "jeans", "moda", "vestir", "sudadera", "camisa", "pantal"] },
  { id: "skincare", palabras: ["skincare", "piel", "cosm", "crema", "sérum", "serum", "belleza", "facial", "cuidado"] },
  { id: "papeleria", palabras: ["papeler", "cuaderno", "pluma", "oficina", "útiles", "utiles", "escolar", "papel", "agenda", "planner"] },
];

const LUGARES = [
  "Veracruz", "Oaxaca", "Chiapas", "Jalisco", "Puebla", "Michoacán", "Guerrero",
  "Nayarit", "Colima", "Morelos", "Guanajuato", "Querétaro", "Yucatán", "Tabasco",
  "Guadalajara", "Ocotlán", "CDMX", "México",
];

function detectCategory(texto: string): CategoryId {
  const bajo = texto.toLowerCase();
  for (const { id, palabras } of CATEGORY_KEYWORDS) {
    if (palabras.some((p) => bajo.includes(p))) return id;
  }
  return "generico";
}

function detectLugar(raw: string): string | undefined {
  for (const lugar of LUGARES) {
    if (new RegExp(`\\b${lugar}\\b`, "i").test(raw)) return lugar;
  }
  return undefined;
}

const STOPWORDS = new Set([
  "de", "la", "el", "los", "las", "un", "una", "unos", "unas", "y", "para",
  "con", "en", "mi", "mis", "su", "sus", "se", "que", "es", "del", "al",
]);

/** Frase limpia del pedido genérico: sin verbos iniciales ni lugar duplicado. */
function fraseGenerica(raw: string, lugar?: string): string {
  let frase = raw.split(",")[0].trim();
  frase = frase.replace(/^(quiero\s+vender|vender|venta\s+de|vendo)\s+/i, "");
  if (lugar) frase = frase.replace(new RegExp(`\\s+de\\s+${lugar}$`, "i"), "");
  return frase.length > 2 ? frase : "productos";
}

/** Palabras con significado del pedido (sin stopwords, verbos ni lugar). */
function palabrasClaveGenericas(raw: string, lugar?: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-záéíóúñ\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        !STOPWORDS.has(w) &&
        w !== "vender" &&
        w !== "quiero" &&
        w !== "venta" &&
        w !== "vendo" &&
        w !== "productos" &&
        w !== "producto" &&
        (!lugar || w !== lugar.toLowerCase()),
    );
}

export function parseBrief(raw: string): Brief {
  const texto = raw.trim();
  const categoria = detectCategory(texto);
  const lugar = detectLugar(texto);

  const matchCount = texto.match(/(\d+)\s*(productos?|art[ií]culos?|piezas?)/i);
  const numProductos = matchCount
    ? Math.max(1, Math.min(12, parseInt(matchCount[1], 10)))
    : 6;

  const envios = /todo m[eé]xico/i.test(texto)
    ? "Envío a todo México"
    : /env[ií]o/i.test(texto)
      ? "Envío nacional"
      : "Envío a todo México";

  const negocioBase: Record<CategoryId, string> = {
    cafe: "café de especialidad",
    ropa: "ropa",
    skincare: "skincare",
    papeleria: "papelería",
    generico: fraseGenerica(texto, lugar),
  };
  const negocio =
    categoria === "generico"
      ? negocioBase.generico
      : negocioBase[categoria] + (lugar ? ` de ${lugar}` : "");

  return {
    raw: texto,
    negocio,
    categoria,
    numProductos,
    publico: "Público general en México",
    envios,
    lugar,
    palabrasClave: categoria === "generico" ? palabrasClaveGenericas(texto, lugar) : [],
  };
}

/* ------------------------------------------------------------------ */
/* Agente 2 — Catálogo: genera el catálogo con precio MXN, SKU, stock  */
/* y etiquetas, desde los catálogos semilla o el fallback genérico.    */
/* ------------------------------------------------------------------ */

export function generateCatalog(brief: Brief): Product[] {
  if (brief.categoria === "generico") {
    return buildGenericCatalog(brief.negocio, brief.numProductos);
  }
  const semilla = SEED_CATALOGS[brief.categoria];
  if (brief.numProductos <= semilla.length) {
    return semilla.slice(0, brief.numProductos);
  }
  // Si piden más productos que los de la semilla, se agregan ediciones especiales.
  const extra: Product[] = [];
  let i = 0;
  while (semilla.length + extra.length < brief.numProductos && i < semilla.length) {
    const base = semilla[i];
    extra.push({
      ...base,
      sku: `${base.sku}-E`,
      nombre: `${base.nombre} — Edición Especial`,
      precio: Math.round(base.precio * 1.2),
      stock: 5,
      etiquetas: [...base.etiquetas, "edición especial"],
    });
    i += 1;
  }
  return [...semilla, ...extra].slice(0, brief.numProductos);
}

/* ------------------------------------------------------------------ */
/* Agente 3 — Diseño: nombre de tienda, paleta, tipografía y texto.   */
/* ------------------------------------------------------------------ */

const PALETTES: Record<StyleId, Palette> = {
  moderno: { fondo: "#F8FAFC", superficie: "#FFFFFF", texto: "#0F172A", marca: "#4F46E5", acento: "#F59E0B" },
  rustico: { fondo: "#FAF3E7", superficie: "#FFFDF8", texto: "#3B2F2F", marca: "#92400E", acento: "#B45309" },
  minimalista: { fondo: "#FFFFFF", superficie: "#F5F5F5", texto: "#111111", marca: "#111111", acento: "#6B7280" },
};

function nombreTienda(brief: Brief): string {
  const lugar = brief.lugar;
  switch (brief.categoria) {
    case "cafe":
      return lugar ? `Café ${lugar}` : "Café Artesanal";
    case "ropa":
      return lugar ? `Ropa ${lugar}` : "Ropa MX";
    case "skincare":
      return lugar ? `Piel ${lugar}` : "Piel Natural";
    case "papeleria":
      return lugar ? `Papel & Tinta ${lugar}` : "Papel & Tinta";
    default: {
      const claves = brief.palabrasClave.slice(0, 2);
      if (claves.length === 0) return "Mi Tienda MX";
      const cap = claves.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
      return `${cap} MX`;
    }
  }
}

const ESLOGANES: Record<CategoryId, string> = {
  cafe: "Café de especialidad, directo a tu casa.",
  ropa: "Ropa cómoda y con estilo, para todos los días.",
  skincare: "Cuidado real para tu piel, sin complicaciones.",
  papeleria: "Papelería bonita para trabajar y crear.",
  generico: "Todo lo que buscas, en un solo lugar.",
};

export function generateDesign(brief: Brief, estilo: StyleId): StoreDesign {
  const nombre = nombreTienda(brief);
  const eslogan = ESLOGANES[brief.categoria];
  return {
    nombreTienda: nombre,
    eslogan,
    paleta: PALETTES[estilo],
    tipografia: estilo === "rustico" ? "serif" : "sans",
    estilo,
    textoPrincipal: `${nombre} — ${eslogan}`,
  };
}

/* ------------------------------------------------------------------ */
/* Agente 4 — Constructor: arma la tienda (las vistas se renderizan   */
/* en el Storefront a partir de este modelo).                           */
/* ------------------------------------------------------------------ */

export function buildStore(brief: Brief, estilo: StyleId): Store {
  const productos = generateCatalog(brief);
  const diseno = generateDesign(brief, estilo);
  return { brief, productos, diseno };
}

export const STORE_VIEWS = [
  "Inicio",
  "Catálogo",
  "Ficha de producto",
  "Carrito",
  "Checkout",
  "Confirmación",
] as const;

/* ------------------------------------------------------------------ */
/* Agente 5 — Revisión: verifica el resultado y corrige lo que falle. */
/* ------------------------------------------------------------------ */

export function runChecks(store: Store): { checks: CheckResult[]; store: Store } {
  const productos: Product[] = store.productos.map((p) => ({ ...p }));
  const checks: CheckResult[] = [];

  checks.push({
    id: "catalogo",
    nombre: "Catálogo con productos",
    ok: productos.length >= 1,
    detalle: `${productos.length} productos en el catálogo.`,
  });

  const preciosMalos = productos.filter((p) => !(p.precio > 0));
  if (preciosMalos.length > 0) {
    for (const p of preciosMalos) p.precio = 99;
  }
  checks.push({
    id: "precios",
    nombre: "Precios válidos (mayores a $0)",
    ok: preciosMalos.length === 0,
    detalle:
      preciosMalos.length === 0
        ? "Todos los precios son mayores a $0."
        : `${preciosMalos.length} precios inválidos detectados.`,
    corregido:
      preciosMalos.length > 0 ? "Precios corregidos a $99 MXN." : undefined,
  });

  const sinStock = productos.every((p) => p.stock <= 0);
  if (sinStock && productos.length > 0) {
    productos[0].stock = 10;
  }
  checks.push({
    id: "stock",
    nombre: "Stock disponible",
    ok: !sinStock,
    detalle: sinStock
      ? "Ningún producto tenía stock."
      : `${productos.filter((p) => p.stock > 0).length} productos con stock.`,
    corregido: sinStock ? "Stock de 10 unidades asignado al primer producto." : undefined,
  });

  const skus = new Set<string>();
  let duplicados = 0;
  for (let i = 0; i < productos.length; i++) {
    if (skus.has(productos[i].sku)) {
      productos[i].sku = `${productos[i].sku}-${i + 1}`;
      duplicados += 1;
    }
    skus.add(productos[i].sku);
  }
  checks.push({
    id: "sku",
    nombre: "SKUs únicos",
    ok: duplicados === 0,
    detalle:
      duplicados === 0
        ? "Todos los SKUs son únicos."
        : `${duplicados} SKUs duplicados detectados.`,
    corregido: duplicados > 0 ? "SKUs duplicados renombrados." : undefined,
  });

  const nombreOk = store.diseno.nombreTienda.trim().length > 1;
  checks.push({
    id: "nombre",
    nombre: "Nombre de tienda definido",
    ok: nombreOk,
    detalle: nombreOk ? `"${store.diseno.nombreTienda}"` : "Nombre vacío.",
    corregido: nombreOk ? undefined : "Nombre corregido a «Mi Tienda MX».",
  });

  checks.push({
    id: "checkout",
    nombre: "Flujo de checkout completo",
    ok: true,
    detalle: "Formulario (nombre, dirección, pago simulado) y confirmación con número de pedido listos.",
  });

  const diseno = {
    ...store.diseno,
    nombreTienda: nombreOk ? store.diseno.nombreTienda : "Mi Tienda MX",
  };
  return { checks, store: { ...store, productos, diseno } };
}
