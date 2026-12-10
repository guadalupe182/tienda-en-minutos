import type { CategoryId, Product } from "./types";

/** Catálogos semilla: productos reales con precio en MXN, SKU, stock y etiquetas. */

export const SEED_CATALOGS: Record<Exclude<CategoryId, "generico">, Product[]> = {
  cafe: [
    { sku: "CAF-001", nombre: "Café de Altura Veracruz 500 g", descripcion: "Tueste medio, notas a cacao y panela. Grano de altura cosechado en Veracruz.", precio: 189, stock: 24, etiquetas: ["grano", "tueste medio"], emoji: "☕" },
    { sku: "CAF-002", nombre: "Café Molido Tueste Medio 250 g", descripcion: "Molido fino listo para cafetera. Aroma intenso y acidez balanceada.", precio: 129, stock: 40, etiquetas: ["molido", "tueste medio"], emoji: "🫘" },
    { sku: "CAF-003", nombre: "Cold Brew 1 L", descripcion: "Café infusionado en frío por 18 horas. Suave, dulce y refrescante.", precio: 149, stock: 18, etiquetas: ["frío", "listo para tomar"], emoji: "🧊" },
    { sku: "CAF-004", nombre: "Café Descafeinado 500 g", descripcion: "Todo el sabor del café de altura, sin cafeína. Tueste medio.", precio: 179, stock: 15, etiquetas: ["descafeinado", "grano"], emoji: "🌙" },
    { sku: "CAF-005", nombre: "Taza de Cerámica Artesanal", descripcion: "Taza de cerámica hecha a mano, 350 ml. Cada pieza es única.", precio: 249, stock: 12, etiquetas: ["cerámica", "artesanal"], emoji: "🏺" },
    { sku: "CAF-006", nombre: "Prensa Francesa 1 L", descripcion: "Prensa francesa de vidrio y acero inoxidable. Para un café de cuerpo completo.", precio: 399, stock: 9, etiquetas: ["prensa", "accesorio"], emoji: "🫖" },
    { sku: "CAF-007", nombre: "Miel de Abeja 350 g", descripcion: "Miel de abeja 100% natural, ideal para endulzar tu café.", precio: 139, stock: 30, etiquetas: ["miel", "natural"], emoji: "🍯" },
    { sku: "CAF-008", nombre: "Galletas de Avena 200 g", descripcion: "Galletas de avena con chispas de chocolate. El acompañamiento perfecto.", precio: 89, stock: 50, etiquetas: ["galletas", "avena"], emoji: "🍪" },
  ],
  ropa: [
    { sku: "ROP-001", nombre: "Playera Básica de Algodón", descripcion: "Playera de algodón 100%, corte regular, disponible en varios colores.", precio: 249, stock: 60, etiquetas: ["playera", "algodón"], emoji: "👕" },
    { sku: "ROP-002", nombre: "Sudadera con Capucha", descripcion: "Sudadera afelpada con capucha y bolsillo canguro. Abrigadora y cómoda.", precio: 549, stock: 25, etiquetas: ["sudadera", "invierno"], emoji: "🧥" },
    { sku: "ROP-003", nombre: "Jeans Slim Fit", descripcion: "Mezclilla con stretch, corte slim. Básicos que combinan con todo.", precio: 699, stock: 20, etiquetas: ["jeans", "mezclilla"], emoji: "👖" },
    { sku: "ROP-004", nombre: "Vestido Floral", descripcion: "Vestido ligero con estampado floral, ideal para el calor.", precio: 599, stock: 14, etiquetas: ["vestido", "floral"], emoji: "👗" },
    { sku: "ROP-005", nombre: "Camisa de Lino", descripcion: "Camisa fresca de lino, manga larga. Elegante sin esfuerzo.", precio: 549, stock: 18, etiquetas: ["camisa", "lino"], emoji: "👔" },
    { sku: "ROP-006", nombre: "Gorra Bordada", descripcion: "Gorra ajustable con bordado. Un básico para todos los días.", precio: 299, stock: 35, etiquetas: ["gorra", "accesorio"], emoji: "🧢" },
    { sku: "ROP-007", nombre: "Calcetines Pack de 3", descripcion: "Tres pares de calcetines de algodón, cómodos y resistentes.", precio: 149, stock: 80, etiquetas: ["calcetines", "pack"], emoji: "🧦" },
    { sku: "ROP-008", nombre: "Chamarra Ligera", descripcion: "Chamarra cortaviento, ligera y resistente al agua.", precio: 899, stock: 10, etiquetas: ["chamarra", "lluvia"], emoji: "🧥" },
  ],
  skincare: [
    { sku: "SKN-001", nombre: "Sérum Vitamina C 30 ml", descripcion: "Sérum antioxidante con vitamina C. Ilumina y unifica el tono de la piel.", precio: 349, stock: 22, etiquetas: ["sérum", "vitamina C"], emoji: "✨" },
    { sku: "SKN-002", nombre: "Crema Hidratante 50 ml", descripcion: "Hidratación por 24 horas con ácido hialurónico. Para todo tipo de piel.", precio: 299, stock: 30, etiquetas: ["crema", "hidratante"], emoji: "🧴" },
    { sku: "SKN-003", nombre: "Limpiador Facial 150 ml", descripcion: "Gel limpiador suave que retira impurezas sin resecar.", precio: 229, stock: 40, etiquetas: ["limpiador", "facial"], emoji: "🫧" },
    { sku: "SKN-004", nombre: "Protector Solar FPS 50", descripcion: "Protección solar de amplio espectro, textura ligera y sin grasa.", precio: 279, stock: 28, etiquetas: ["protector", "FPS 50"], emoji: "☀️" },
    { sku: "SKN-005", nombre: "Mascarilla de Arcilla", descripcion: "Mascarilla purificante de arcilla. Limpieza profunda una vez por semana.", precio: 199, stock: 16, etiquetas: ["mascarilla", "arcilla"], emoji: "🎭" },
    { sku: "SKN-006", nombre: "Tónico Facial 200 ml", descripcion: "Tónico sin alcohol que equilibra el pH y prepara la piel.", precio: 249, stock: 25, etiquetas: ["tónico", "facial"], emoji: "💧" },
    { sku: "SKN-007", nombre: "Contorno de Ojos 15 ml", descripcion: "Reduce ojeras y líneas finas. Con cafeína y péptidos.", precio: 329, stock: 12, etiquetas: ["ojos", "antiedad"], emoji: "👁️" },
    { sku: "SKN-008", nombre: "Kit Rutina Completa", descripcion: "Limpiador, tónico, sérum y crema. Todo lo que tu piel necesita.", precio: 899, stock: 8, etiquetas: ["kit", "rutina"], emoji: "🎁" },
  ],
  papeleria: [
    { sku: "PAP-001", nombre: "Cuaderno Cosido A5", descripcion: "Cuaderno de 100 hojas rayadas, cosido y con portada dura.", precio: 129, stock: 45, etiquetas: ["cuaderno", "A5"], emoji: "📓" },
    { sku: "PAP-002", nombre: "Plumas de Gel Pack de 6", descripcion: "Seis plumas de gel de colores, trazo suave de 0.5 mm.", precio: 149, stock: 70, etiquetas: ["plumas", "gel"], emoji: "🖊️" },
    { sku: "PAP-003", nombre: "Washi Tape Pack de 5", descripcion: "Cintas decorativas washi en 5 diseños. Para diarios y manualidades.", precio: 119, stock: 33, etiquetas: ["washi", "decoración"], emoji: "🎨" },
    { sku: "PAP-004", nombre: "Mochila de Canvas", descripcion: "Mochila resistente de lona con compartimento para laptop de 15\".", precio: 649, stock: 11, etiquetas: ["mochila", "canvas"], emoji: "🎒" },
    { sku: "PAP-005", nombre: "Planner Semanal 2026", descripcion: "Agenda semanal con espacio para metas y hábitos. Todo el año.", precio: 299, stock: 20, etiquetas: ["planner", "2026"], emoji: "📅" },
    { sku: "PAP-006", nombre: "Marcadores Punta Fina 12", descripcion: "Doce marcadores de punta fina, colores vibrantes que no traspasan.", precio: 189, stock: 26, etiquetas: ["marcadores", "colores"], emoji: "🖍️" },
    { sku: "PAP-007", nombre: "Notas Adhesivas Pack", descripcion: "Pack de notas adhesivas de colores, 6 blocks de 100 hojas.", precio: 79, stock: 90, etiquetas: ["notas", "adhesivas"], emoji: "📝" },
    { sku: "PAP-008", nombre: "Estuche de Tela", descripcion: "Estuche de tela con cierre, cabe todo tu kit de escritura.", precio: 179, stock: 31, etiquetas: ["estuche", "tela"], emoji: "👝" },
  ],
};

/** Fallback genérico: cuando el pedido no encaja con ningún catálogo semilla. */
export function buildGenericCatalog(negocio: string, numProductos: number): Product[] {
  const base = negocio.trim().length > 1 ? negocio.trim() : "Producto";
  const cap = base.charAt(0).toUpperCase() + base.slice(1);
  const plantillas: Array<Omit<Product, "sku">> = [
    { nombre: `${cap} Básico`, descripcion: `La versión esencial de ${base}, ideal para empezar.`, precio: 149, stock: 30, etiquetas: ["básico"], emoji: "📦" },
    { nombre: `${cap} Estándar`, descripcion: `La opción equilibrada de ${base}: calidad y buen precio.`, precio: 299, stock: 25, etiquetas: ["estándar"], emoji: "⭐" },
    { nombre: `${cap} Premium`, descripcion: `La mejor versión de ${base}, con acabados superiores.`, precio: 499, stock: 12, etiquetas: ["premium"], emoji: "💎" },
    { nombre: `Kit Inicial ${cap}`, descripcion: `Todo lo necesario para arrancar con ${base} en un solo paquete.`, precio: 599, stock: 15, etiquetas: ["kit"], emoji: "🎁" },
    { nombre: `${cap} Edición Especial`, descripcion: `Edición limitada de ${base}. Cuando se acaba, se acaba.`, precio: 699, stock: 8, etiquetas: ["edición", "limitada"], emoji: "🔥" },
    { nombre: `Accesorio ${cap}`, descripcion: `El complemento perfecto para tu ${base}.`, precio: 199, stock: 40, etiquetas: ["accesorio"], emoji: "🧩" },
    { nombre: `${cap} Familiar`, descripcion: `Presentación grande de ${base}, pensada para compartir.`, precio: 399, stock: 18, etiquetas: ["familiar"], emoji: "👨‍👩‍👧" },
    { nombre: `${cap} Mini`, descripcion: `Versión compacta de ${base}, ideal para probar o regalar.`, precio: 99, stock: 50, etiquetas: ["mini"], emoji: "🎀" },
  ];
  // Si piden más productos que plantillas, se ciclan con variantes numeradas.
  const cantidad = Math.max(1, Math.min(numProductos, 12));
  const resultado: Product[] = [];
  for (let i = 0; i < cantidad; i++) {
    const baseTpl = plantillas[i % plantillas.length];
    const vuelta = Math.floor(i / plantillas.length);
    const sufijo = vuelta === 0 ? "" : vuelta === 1 ? " II" : ` (${vuelta + 1})`;
    resultado.push({
      ...baseTpl,
      nombre: `${baseTpl.nombre}${sufijo}`,
      precio: baseTpl.precio + vuelta * 50,
      sku: `GEN-${String(i + 1).padStart(3, "0")}`,
    });
  }
  return resultado;
}
