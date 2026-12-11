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
(persistente en `localStorage`), checkout con pago real en modo prueba con
Stripe (o pago simulado si no hay llave configurada), y confirmación con
número de pedido y comprobante por correo. Catálogos semilla para café, ropa,
skincare y papelería, más un fallback genérico para cualquier otro pedido.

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

Pago con Stripe (opcional, modo prueba): pon tu `STRIPE_SECRET_KEY`
(`sk_test_...`, cuenta GDEV Software Solutions) en `.env.local` y en Vercel →
Settings → Environment Variables. **Nunca en el código: el repo es público.**
Con la llave, el checkout crea una sesión de pago en la página segura de
Stripe (tarjeta de prueba `4242 4242 4242 4242`) y al volver verifica el pago
antes de mostrar la confirmación. Sin la llave, el checkout es simulado como
antes. La tienda se guarda en `localStorage` para que el regreso desde Stripe
no la pierda.

Build de producción:

```bash
npm run build
npm start
```

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Resend (opcional) para el comprobante del pedido por correo
- Stripe Checkout (opcional, modo prueba) para el pago real; sin llave, el checkout es simulado

## Estructura

- `app/page.tsx` — orquestador: brief → workflow → tienda (la tienda se guarda en `localStorage`)
- `app/api/send-receipt/route.ts` — comprobante del pedido por correo con Resend
- `app/api/checkout/route.ts` — crea la sesión de pago de Stripe (GET dice si hay llave)
- `app/api/checkout/verify/route.ts` — verifica si una sesión de Stripe ya fue pagada
- `components/WorkflowPanel.tsx` — los 5 agentes ejecutándose en vivo
- `components/Storefront.tsx` — tienda: inicio, catálogo, producto, carrito, checkout, confirmación
- `lib/agents.ts` — pipeline de agentes (funciones puras)
- `lib/seeds.ts` — catálogos semilla
- `lib/types.ts` — tipos

## Panel de Deska (community panel, +10 pts extra)

La carpeta `panel-tienda-en-minutos/` es la exportación estática de la app
como Community Panel de Deska (validada con la herramienta oficial:
`checkPanelFolder` ok, sin errores ni warnings). Dentro de Deska corre el
flujo completo — brief, 5 agentes, tienda, carrito y checkout — con pago
siempre simulado (el sandbox no permite salir a Stripe) y el comprobante por
correo vía la API de la app en Vercel (con CORS habilitado). Para enviarlo a
revisión hay que cargarlo en la app de escritorio de Deska: Marketplace →
Yours → My panels → Create a panel → Load a folder → `panel-tienda-en-minutos/`
→ Submit for review. La app web (app.deska.dev) no puede cargarlo ni enviarlo.

## Pendiente

- Video de hasta 2 minutos + descripción (entrega del Deskathon). — Hecho: video publicado y entrega registrada 10 dic 17:33.
- Panel de Deska como community panel (+10 pts extra). — Carpeta lista en `panel-tienda-en-minutos/`; pendiente enviar a revisión desde la app de escritorio y, si se aprueba antes del sáb 12 dic 12:00, anotarlo en la entrega.
