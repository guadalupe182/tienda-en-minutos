import Stripe from "stripe";

// Checkout con Stripe (modo prueba): crea una sesión de pago y devuelve
// la URL de la página segura de Stripe. Sin STRIPE_SECRET_KEY responde
// { configured: false } y la tienda sigue funcionando con pago simulado.

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

export async function GET() {
  return Response.json({ configured: !!process.env.STRIPE_SECRET_KEY });
}

export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return Response.json({ configured: false });
  }
  let body: {
    numero?: string;
    email?: string;
    nombre?: string;
    items?: Array<{ sku: string; nombre: string; precio: number; cantidad: number; emoji?: string }>;
    subtotal?: number;
    envio?: number;
    total?: number;
    tienda?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo inválido." }, { status: 400 });
  }
  if (!body?.email || !body?.numero || !Array.isArray(body.items) || body.items.length === 0) {
    return Response.json({ error: "Faltan datos del pedido." }, { status: 400 });
  }
  if (typeof body.total !== "number" || body.total < 10) {
    return Response.json({ error: "El total mínimo para pagar con Stripe es $10.00 MXN." }, { status: 400 });
  }
  const origin = new URL(request.url).origin;
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = body.items.map((i) => ({
    quantity: Math.max(1, Math.floor(i.cantidad)),
    price_data: {
      currency: "mxn",
      unit_amount: Math.round(i.precio * 100),
      product_data: { name: i.nombre, description: `SKU ${i.sku}` },
    },
  }));
  if (typeof body.envio === "number" && body.envio > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "mxn",
        unit_amount: Math.round(body.envio * 100),
        product_data: { name: "Envío" },
      },
    });
  }
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "mxn",
      customer_email: body.email,
      line_items: lineItems,
      success_url: `${origin}/?pago=exito&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?pago=cancelado`,
      metadata: { numero: body.numero, tienda: body.tienda ?? "Tienda en minutos" },
    });
    return Response.json({ url: session.url, sessionId: session.id });
  } catch (e) {
    console.error("Error creando sesión de Stripe:", e);
    return Response.json({ error: "No se pudo crear el pago con Stripe." }, { status: 500 });
  }
}
