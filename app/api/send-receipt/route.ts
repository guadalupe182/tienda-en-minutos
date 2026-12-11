import { Resend } from "resend";
import type { Order } from "../../../lib/types";
import { mxn } from "../../../lib/agents";

// POST /api/send-receipt — envía el comprobante del pedido por correo con Resend.
// Requiere RESEND_API_KEY en el entorno (local: .env.local; Vercel: Environment Variables).
// Sin la llave, responde { sent: false, configured: false } y la tienda sigue funcionando:
// el pedido se confirma igual, solo no se envía el correo.

type ReceiptBody = Order & { tienda?: string; pagoStripe?: boolean };

// CORS para el panel de Deska: el panel corre en un iframe con origen opaco
// (Origin: null), así que el comprobante solo llega si la respuesta permite
// cualquier origen. Todas las respuestas llevan CORS para que el panel pueda
// leer el resultado sin romper el flujo.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return Response.json({ sent: false, configured: false }, { headers: corsHeaders });
  }

  let body: ReceiptBody;
  try {
    body = (await request.json()) as ReceiptBody;
  } catch {
    return Response.json({ sent: false, error: "JSON inválido" }, { status: 400, headers: corsHeaders });
  }
  if (!body?.email || !body?.numero || !Array.isArray(body.items)) {
    return Response.json({ sent: false, error: "Faltan datos del pedido" }, { status: 400, headers: corsHeaders });
  }

  const tienda = body.tienda || "Tienda en minutos";
  // Remitente con dominio verificado (gdevsoftware.com): así el comprobante
  // llega a cualquier correo del checkout, no solo al de la cuenta.
  const from = process.env.RESEND_FROM || "Tienda en minutos <contacto@gdevsoftware.com>";
  const resend = new Resend(apiKey);

  // Formato del comprobante tomado del POS-lite (EmailService.sendSaleReceipt):
  // tabla Producto | Cantidad | Precio | Subtotal, TOTAL al pie y método de pago.
  const rows = body.items
    .map(
      (i) =>
        `<tr><td style="border:1px solid #ddd;padding:8px;">${escapeHtml(i.emoji)} ${escapeHtml(i.nombre)}</td><td style="border:1px solid #ddd;padding:8px;text-align:center;">${i.cantidad}</td><td style="border:1px solid #ddd;padding:8px;text-align:right;">${mxn(i.precio)}</td><td style="border:1px solid #ddd;padding:8px;text-align:right;">${mxn(i.precio * i.cantidad)}</td></tr>`,
    )
    .join("");

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset='UTF-8'><title>Comprobante de compra</title></head>
    <body style='font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;'>
      <div style='max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>
        <div style='background-color: #4F46E5; padding: 20px; text-align: center; color: white;'>
          <h2 style='margin: 0;'>¡Gracias por tu compra!</h2>
        </div>
        <div style='padding: 20px;'>
          <p>Hola <strong>${escapeHtml(body.nombre)}</strong>,</p>
          <p>Tu pedido <strong>${escapeHtml(body.numero)}</strong> de <strong>${escapeHtml(tienda)}</strong> ha sido confirmado (${escapeHtml(body.fecha)}).</p>
          <table style='width: 100%; border-collapse: collapse; margin: 20px 0;'>
            <thead>
              <tr style='background-color: #f2f2f2;'>
                <th style='border:1px solid #ddd; padding:8px;'>Producto</th>
                <th style='border:1px solid #ddd; padding:8px;'>Cantidad</th>
                <th style='border:1px solid #ddd; padding:8px;'>Precio</th>
                <th style='border:1px solid #ddd; padding:8px;'>Subtotal</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
              <tr><td colspan='3' style='border:1px solid #ddd; padding:8px; text-align:right;'>Subtotal</td><td style='border:1px solid #ddd; padding:8px; text-align:right;'>${mxn(body.subtotal)}</td></tr>
              <tr><td colspan='3' style='border:1px solid #ddd; padding:8px; text-align:right;'>Envío a ${escapeHtml(body.ciudad)}, ${escapeHtml(body.estado)}</td><td style='border:1px solid #ddd; padding:8px; text-align:right;'>${body.envio === 0 ? "Gratis" : mxn(body.envio)}</td></tr>
              <tr style='background-color: #f9f9f9;'><td colspan='3' style='border:1px solid #ddd; padding:8px; text-align:right;'><strong>TOTAL</strong></td><td style='border:1px solid #ddd; padding:8px; text-align:right;'><strong>${mxn(body.total)}</strong></td></tr>
            </tfoot>
          </table>
          <p><strong>Método de pago:</strong> ${body.pagoStripe ? "Stripe (modo prueba)" : "Pago simulado"}</p>
          <p><strong>Envío a:</strong> ${escapeHtml(body.direccion)}, ${escapeHtml(body.ciudad)}, ${escapeHtml(body.estado)} ${escapeHtml(body.cp)}.</p>
          <p style='color: #666; font-size: 12px;'>Este es un comprobante electrónico de tu compra. ${body.pagoStripe ? "Pagado con Stripe en modo prueba: sin cargos reales." : "Pago simulado: en esta demo no se realizó ningún cargo real."}</p>
        </div>
        <div style='background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 11px; color: #888;'>
          ${escapeHtml(tienda)} - Tienda creada con agentes en el Deskathon 2026
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: body.email,
      subject: `Tu pedido ${body.numero} está confirmado`,
      html,
    });
    if (error) {
      return Response.json({ sent: false, error: error.message }, { status: 502, headers: corsHeaders });
    }
    return Response.json({ sent: true, id: data?.id }, { headers: corsHeaders });
  } catch {
    return Response.json({ sent: false, error: "No se pudo enviar el correo" }, { status: 502, headers: corsHeaders });
  }
}
