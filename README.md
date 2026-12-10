# Tienda en minutos — Deskathon 2026

> Pide tu tienda en lenguaje normal. Los agentes hacen el resto.

**Equipo:** Adrián Rosas + Muse · **Evento:** Deskathon 2026, Guadalajara (10–12 dic 2026)

## Qué es

«Tienda en minutos» es un workflow con agentes, no un chatbot. El usuario escribe
en lenguaje normal qué quiere vender (ej. «café de especialidad de Veracruz,
6 productos, envío a todo México»), elige un estilo (moderno, rústico o
minimalista) y pulsa **Crear mi tienda**. Cinco agentes ejecutan visiblemente,
paso a paso, cada uno con su estado, registro de acciones y resultados:

1. **Agente Brief** — convierte el pedido en un brief estructurado.
2. **Agente Catálogo** — genera el catálogo (nombre, descripción, precio en MXN, SKU, stock, etiquetas).
3. **Agente Diseño** — define nombre de tienda, paleta, tipografía y texto principal.
4. **Agente Constructor** — arma la tienda: inicio, catálogo, ficha de producto, carrito, checkout y confirmación.
5. **Agente Revisión** — verifica precios, stock y el flujo de checkout, y corrige lo que falle.

El resultado es una tienda real y usable: ver productos, agregar al carrito
(persistente en `localStorage`), checkout con formulario y pago simulado, y
confirmación con número de pedido. Catálogos semilla para café, ropa, skincare
y papelería, más un fallback genérico para cualquier otro pedido.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Comprobante por correo (opcional): copia `.env.example` a `.env.local` y pon
tu `RESEND_API_KEY` de [Resend](https://resend.com). Sin la llave, la tienda
funciona igual, solo no se envía el comprobante. En Vercel, la misma llave va
en Settings → Environment Variables.

Build de producción:

```bash
npm run build
npm start
```

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Resend (opcional) para el comprobante del pedido por correo
- Sin pagos reales: el checkout es simulado. Todo lo demás corre en el navegador.

## Estructura

- `app/page.tsx` — orquestador: brief → workflow → tienda
- `app/api/send-receipt/route.ts` — comprobante del pedido por correo con Resend
- `components/WorkflowPanel.tsx` — los 5 agentes ejecutándose en vivo
- `components/Storefront.tsx` — tienda: inicio, catálogo, producto, carrito, checkout, confirmación
- `lib/agents.ts` — pipeline de agentes (funciones puras)
- `lib/seeds.ts` — catálogos semilla
- `lib/types.ts` — tipos

## Pendiente

- Video de hasta 2 minutos + descripción (entrega del Deskathon).
- Panel de Deska como community panel (+10 pts extra).
