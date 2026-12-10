import Stripe from "stripe";
import { connection } from "next/server";

// Verifica si una sesión de Checkout de Stripe ya fue pagada.
// GET /api/checkout/verify?session_id=cs_test_...

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

export async function GET(request: Request) {
  await connection(); // La respuesta depende del session_id: nunca estática.
  const stripe = getStripe();
  if (!stripe) {
    return Response.json({ configured: false });
  }
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId) {
    return Response.json({ error: "Falta session_id." }, { status: 400 });
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return Response.json({
      paid: session.payment_status === "paid",
      payment_status: session.payment_status,
      amount_total: session.amount_total,
      currency: session.currency,
      email: session.customer_details?.email ?? session.customer_email ?? null,
      numero: session.metadata?.numero ?? null,
    });
  } catch (e) {
    console.error("Error verificando sesión de Stripe:", e);
    return Response.json({ error: "No se pudo verificar el pago." }, { status: 500 });
  }
}
