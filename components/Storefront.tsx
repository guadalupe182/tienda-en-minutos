"use client";

import { useEffect, useRef, useState } from "react";
import type { CartItem, Order, Product, Store } from "../lib/types";
import { mxn } from "../lib/agents";

type View = "inicio" | "catalogo" | "producto" | "carrito" | "checkout" | "confirmacion";

const CART_KEY = "tienda-en-minutos:carrito:v1";
const PENDING_KEY = "tienda-en-minutos:pedido-pendiente:v1";
const ENVIO_GRATIS_DESDE = 499;
const COSTO_ENVIO = 79;

export default function Storefront({ store, onReset }: { store: Store; onReset: () => void }) {
  const { diseno, productos, brief } = store;
  const paleta = diseno.paleta;
  const [view, setView] = useState<View>("inicio");
  const [selected, setSelected] = useState<Product | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [receipt, setReceipt] = useState<"idle" | "sending" | "sent" | "error" | "disabled">("idle");
  const receiptFor = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [paidWithStripe, setPaidWithStripe] = useState(false);
  const [payNotice, setPayNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Stripe: saber si el pago real está configurado y atender el regreso
  // desde la página de pago (pago=exito con session_id, o pago=cancelado).
  useEffect(() => {
    fetch("/api/checkout")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setStripeConfigured(d.configured === true))
      .catch(() => setStripeConfigured(false));
    const params = new URLSearchParams(window.location.search);
    const pago = params.get("pago");
    if (pago === "cancelado") {
      setPayNotice("Pago cancelado: tu carrito sigue intacto, puedes intentarlo de nuevo.");
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }
    if (pago !== "exito") return;
    const sessionId = params.get("session_id");
    if (!sessionId) return;
    setVerifying(true);
    fetch(`/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((d: { paid?: boolean; configured?: boolean }) => {
        if (d.configured === false) {
          setPayNotice("El pago se hizo, pero no se pudo verificar (Stripe no configurado).");
          return;
        }
        if (!d.paid) {
          setPayNotice("El pago no se completó. Tu carrito sigue intacto.");
          return;
        }
        try {
          const raw = window.localStorage.getItem(PENDING_KEY);
          if (!raw) return;
          const pending = JSON.parse(raw) as Order;
          window.localStorage.removeItem(PENDING_KEY);
          setPaidWithStripe(true);
          setOrder(pending);
          setCart([]);
          setView("confirmacion");
        } catch {
          setPayNotice("El pago se completó, pero no se pudo recuperar tu pedido. Revisa tu correo: el comprobante viene en camino.");
        }
      })
      .catch(() => setPayNotice("No se pudo verificar el pago. Revisa tu correo: si llegó el comprobante, el pedido quedó."))
      .finally(() => {
        setVerifying(false);
        window.history.replaceState(null, "", window.location.pathname);
      });
  }, []);

  async function payWithStripe(o: Order) {
    try {
      window.localStorage.setItem(PENDING_KEY, JSON.stringify(o));
    } catch {
      setPayNotice("No se pudo guardar tu pedido para volver del pago. Inténtalo de nuevo.");
      return;
    }
    setPayNotice(null);
    let data: { url?: string; configured?: boolean; error?: string };
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...o, tienda: diseno.nombreTienda }),
      });
      data = await r.json();
    } catch {
      setPayNotice("No se pudo conectar con Stripe. Inténtalo de nuevo.");
      return;
    }
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    if (data.configured === false) {
      // Stripe no configurado: caer al pago simulado sin perder el pedido.
      setOrder(o);
      setCart([]);
      setView("confirmacion");
      window.scrollTo({ top: 0 });
      return;
    }
    setPayNotice(data.error ?? "No se pudo crear el pago con Stripe. Inténtalo de nuevo.");
  }

  // Carrito persistente en localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (raw) setCart(JSON.parse(raw) as CartItem[]);
    } catch {
      // Si el carrito guardado está corrupto, se empieza vacío.
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Sin almacenamiento disponible: el carrito solo vive en memoria.
    }
  }, [cart, loaded]);

  // Comprobante por correo con Resend, una sola vez por pedido.
  // Si Resend no está configurado (sin RESEND_API_KEY), no se muestra nada y el pedido sigue igual.
  useEffect(() => {
    if (!order || receiptFor.current === order.numero) return;
    receiptFor.current = order.numero;
    setReceipt("sending");
    fetch("/api/send-receipt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...order, tienda: diseno.nombreTienda, pagoStripe: paidWithStripe }),
    })
      .then((r) => r.json())
      .then((d: { sent?: boolean; configured?: boolean }) => {
        if (d.sent) setReceipt("sent");
        else if (d.configured === false) setReceipt("disabled");
        else setReceipt("error");
      })
      .catch(() => setReceipt("error"));
  }, [order, diseno.nombreTienda]);

  const fontFamily = diseno.tipografia === "serif" ? "Georgia, 'Times New Roman', serif" : "ui-sans-serif, system-ui, sans-serif";
  const cartCount = cart.reduce((n, i) => n + i.cantidad, 0);
  const subtotal = cart.reduce((n, i) => n + i.precio * i.cantidad, 0);
  const envio = cart.length === 0 ? 0 : subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
  const total = subtotal + envio;

  function addToCart(product: Product, qty: number) {
    setCart((prev) => {
      const found = prev.find((i) => i.sku === product.sku);
      if (found) {
        return prev.map((i) =>
          i.sku === product.sku ? { ...i, cantidad: Math.min(i.cantidad + qty, product.stock) } : i,
        );
      }
      return [...prev, { sku: product.sku, nombre: product.nombre, precio: product.precio, emoji: product.emoji, cantidad: Math.min(qty, product.stock) }];
    });
  }

  function changeQty(sku: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => ({ ...i, cantidad: i.cantidad + delta }))
        .filter((i) => i.cantidad > 0),
    );
  }

  function removeItem(sku: string) {
    setCart((prev) => prev.filter((i) => i.sku !== sku));
  }

  function openProduct(p: Product) {
    setSelected(p);
    setCantidad(1);
    setView("producto");
  }

  function go(viewName: View) {
    setView(viewName);
    window.scrollTo({ top: 0 });
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: paleta.fondo, color: paleta.texto, fontFamily }}
    >
      {/* Header de la tienda */}
      <header className="sticky top-0 z-10 border-b" style={{ backgroundColor: paleta.superficie, borderColor: paleta.acento + "55" }}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <button onClick={() => go("inicio")} className="text-left">
            <span className="text-xl font-bold" style={{ color: paleta.marca }}>{diseno.nombreTienda}</span>
            <span className="block text-xs opacity-70">{diseno.eslogan}</span>
          </button>
          <nav className="ml-auto flex items-center gap-1 sm:gap-2">
            <button onClick={() => go("inicio")} className={`px-3 py-2 rounded-lg text-sm font-semibold ${view === "inicio" ? "underline underline-offset-4" : ""}`}>Inicio</button>
            <button onClick={() => go("catalogo")} className={`px-3 py-2 rounded-lg text-sm font-semibold ${view === "catalogo" ? "underline underline-offset-4" : ""}`}>Catálogo</button>
            <button
              onClick={() => go("carrito")}
              className="px-3 py-2 rounded-lg text-sm font-bold text-white flex items-center gap-2"
              style={{ backgroundColor: paleta.marca }}
            >
              🛒 Carrito {cartCount > 0 && <span className="bg-white/25 rounded-full px-2 py-0.5 text-xs">{cartCount}</span>}
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {(verifying || payNotice) && (
          <div className="rounded-2xl p-4 mb-6 font-semibold" style={{ backgroundColor: paleta.superficie }}>
            {verifying ? "Verificando tu pago con Stripe…" : payNotice}
          </div>
        )}
        {view === "inicio" && (
          <section>
            <div className="rounded-3xl p-8 sm:p-12 text-white" style={{ backgroundColor: paleta.marca }}>
              <p className="text-sm font-semibold uppercase tracking-widest opacity-80">Tienda creada con agentes</p>
              <h1 className="text-3xl sm:text-5xl font-bold mt-2 leading-tight">{diseno.textoPrincipal}</h1>
              <p className="mt-3 text-lg opacity-90">
                {brief.envios} · {stripeConfigured ? "Pago con Stripe (modo prueba)" : "Pago simulado"} · {productos.length} productos listos para vender
              </p>
              <button
                onClick={() => go("catalogo")}
                className="mt-6 px-6 py-3 rounded-xl font-bold bg-white"
                style={{ color: paleta.marca }}
              >
                Ver catálogo →
              </button>
            </div>

            <h2 className="text-2xl font-bold mt-10 mb-4">Destacados</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {productos.slice(0, 3).map((p) => (
                <ProductCard key={p.sku} product={p} paleta={paleta} onOpen={openProduct} onAdd={addToCart} />
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-4 mt-10">
              <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
                <p className="text-2xl">🚚</p>
                <p className="font-bold mt-2">{brief.envios}</p>
                <p className="text-sm opacity-70">Envío gratis en pedidos desde {mxn(ENVIO_GRATIS_DESDE)}.</p>
              </div>
              <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
                <p className="text-2xl">🔒</p>
                <p className="font-bold mt-2">Compra segura</p>
                <p className="text-sm opacity-70">
                  {stripeConfigured
                    ? "Pago con Stripe en modo prueba: sin cargos reales."
                    : "Pago simulado: en esta demo no se realiza ningún cargo real."}
                </p>
              </div>
              <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
                <p className="text-2xl">🤖</p>
                <p className="font-bold mt-2">Creada por agentes</p>
                <p className="text-sm opacity-70">Brief, catálogo, diseño, construcción y revisión, sin escribir código.</p>
              </div>
            </div>
          </section>
        )}

        {view === "catalogo" && (
          <section>
            <h1 className="text-3xl font-bold">Catálogo</h1>
            <p className="opacity-70 mt-1">{productos.length} productos · Precios en MXN · {brief.envios}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
              {productos.map((p) => (
                <ProductCard key={p.sku} product={p} paleta={paleta} onOpen={openProduct} onAdd={addToCart} />
              ))}
            </div>
          </section>
        )}

        {view === "producto" && selected && (
          <section>
            <button onClick={() => go("catalogo")} className="text-sm font-semibold underline underline-offset-2">← Volver al catálogo</button>
            <div className="grid md:grid-cols-2 gap-8 mt-4">
              <div className="rounded-3xl flex items-center justify-center text-[120px] py-10" style={{ backgroundColor: paleta.superficie }}>
                <span aria-hidden>{selected.emoji}</span>
              </div>
              <div>
                <div className="flex flex-wrap gap-2">
                  {selected.etiquetas.map((t) => (
                    <span key={t} className="text-xs px-2 py-1 rounded-full border" style={{ borderColor: paleta.acento }}>{t}</span>
                  ))}
                </div>
                <h1 className="text-3xl font-bold mt-3">{selected.nombre}</h1>
                <p className="text-sm opacity-60 mt-1">SKU: {selected.sku}</p>
                <p className="mt-4 text-lg">{selected.descripcion}</p>
                <p className="text-3xl font-bold mt-4" style={{ color: paleta.marca }}>{mxn(selected.precio)}</p>
                <p className="text-sm mt-1">
                  {selected.stock > 0 ? (
                    <span className="font-semibold">✓ En stock ({selected.stock} disponibles)</span>
                  ) : (
                    <span className="font-semibold text-red-600">Sin stock por ahora</span>
                  )}
                </p>
                {selected.stock <= 5 && selected.stock > 0 && (
                  <p className="text-sm font-bold text-amber-700 mt-1">¡Quedan {selected.stock}! Apúrate.</p>
                )}
                <div className="flex items-center gap-3 mt-6">
                  <label className="text-sm font-semibold">Cantidad</label>
                  <div className="flex items-center border rounded-xl overflow-hidden" style={{ borderColor: paleta.acento }}>
                    <button className="px-3 py-2 font-bold" onClick={() => setCantidad((c) => Math.max(1, c - 1))} aria-label="Quitar uno">−</button>
                    <span className="px-3 font-bold">{cantidad}</span>
                    <button className="px-3 py-2 font-bold" onClick={() => setCantidad((c) => Math.min(selected.stock, c + 1))} aria-label="Agregar uno">+</button>
                  </div>
                  <button
                    disabled={selected.stock <= 0}
                    onClick={() => { addToCart(selected, cantidad); go("carrito"); }}
                    className="px-5 py-2.5 rounded-xl font-bold text-white disabled:opacity-40"
                    style={{ backgroundColor: paleta.marca }}
                  >
                    Agregar al carrito
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {view === "carrito" && (
          <section>
            <h1 className="text-3xl font-bold">Tu carrito</h1>
            {cart.length === 0 ? (
              <div className="rounded-2xl p-8 mt-6 text-center" style={{ backgroundColor: paleta.superficie }}>
                <p className="text-5xl" aria-hidden>🛒</p>
                <p className="font-bold text-lg mt-3">Tu carrito está vacío</p>
                <p className="opacity-70">Explora el catálogo y agrega tus favoritos.</p>
                <button onClick={() => go("catalogo")} className="mt-5 px-5 py-2.5 rounded-xl font-bold text-white" style={{ backgroundColor: paleta.marca }}>
                  Ver catálogo →
                </button>
              </div>
            ) : (
              <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-6">
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.sku} className="rounded-2xl p-4 flex items-center gap-4" style={{ backgroundColor: paleta.superficie }}>
                      <span className="text-4xl" aria-hidden>{item.emoji}</span>
                      <div className="flex-1">
                        <p className="font-bold">{item.nombre}</p>
                        <p className="text-sm opacity-70">{mxn(item.precio)} c/u · SKU {item.sku}</p>
                      </div>
                      <div className="flex items-center border rounded-xl overflow-hidden" style={{ borderColor: paleta.acento }}>
                        <button className="px-3 py-1.5 font-bold" onClick={() => changeQty(item.sku, -1)} aria-label="Quitar uno">−</button>
                        <span className="px-2 font-bold">{item.cantidad}</span>
                        <button className="px-3 py-1.5 font-bold" onClick={() => changeQty(item.sku, 1)} aria-label="Agregar uno">+</button>
                      </div>
                      <p className="font-bold w-24 text-right">{mxn(item.precio * item.cantidad)}</p>
                      <button onClick={() => removeItem(item.sku)} className="text-sm underline opacity-70" aria-label={`Quitar ${item.nombre}`}>Quitar</button>
                    </div>
                  ))}
                </div>
                <aside className="rounded-2xl p-5 h-fit" style={{ backgroundColor: paleta.superficie }}>
                  <h2 className="font-bold text-lg">Resumen</h2>
                  <div className="flex justify-between mt-3 text-sm"><span>Subtotal</span><span>{mxn(subtotal)}</span></div>
                  <div className="flex justify-between mt-1 text-sm">
                    <span>Envío</span>
                    <span>{envio === 0 ? "Gratis 🎉" : mxn(envio)}</span>
                  </div>
                  {envio > 0 && (
                    <p className="text-xs opacity-70 mt-1">Envío gratis desde {mxn(ENVIO_GRATIS_DESDE)}. Te faltan {mxn(ENVIO_GRATIS_DESDE - subtotal)}.</p>
                  )}
                  <div className="flex justify-between mt-3 pt-3 border-t font-bold text-lg"><span>Total</span><span>{mxn(total)}</span></div>
                  <button onClick={() => go("checkout")} className="w-full mt-4 px-5 py-3 rounded-xl font-bold text-white" style={{ backgroundColor: paleta.marca }}>
                    Ir a checkout →
                  </button>
                  <button onClick={() => go("catalogo")} className="w-full mt-2 text-sm font-semibold underline underline-offset-2">Seguir comprando</button>
                </aside>
              </div>
            )}
          </section>
        )}

        {view === "checkout" && (
          <CheckoutForm
            paleta={paleta}
            cart={cart}
            subtotal={subtotal}
            envio={envio}
            total={total}
            stripeConfigured={stripeConfigured}
            onStripePay={payWithStripe}
            onBack={() => go("carrito")}
            onConfirm={(o) => { setOrder(o); setCart([]); setView("confirmacion"); window.scrollTo({ top: 0 }); }}
          />
        )}

        {view === "confirmacion" && order && (
          <section className="max-w-2xl mx-auto text-center">
            <div className="rounded-3xl p-8" style={{ backgroundColor: paleta.superficie }}>
              <p className="text-6xl" aria-hidden>✅</p>
              <h1 className="text-3xl font-bold mt-3">¡Pedido confirmado!</h1>
              <p className="mt-2 opacity-80">Gracias por tu compra, {order.nombre}. Te enviamos los detalles a {order.email}.</p>
              <p className="mt-4 text-sm opacity-70">Número de pedido</p>
              <p className="text-2xl font-mono font-bold" style={{ color: paleta.marca }}>{order.numero}</p>
              <p className="text-sm opacity-70 mt-1">{order.fecha}</p>
              <div className="text-left mt-6 space-y-2">
                {order.items.map((i) => (
                  <div key={i.sku} className="flex justify-between text-sm">
                    <span>{i.emoji} {i.nombre} × {i.cantidad}</span>
                    <span className="font-semibold">{mxn(i.precio * i.cantidad)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm pt-2 border-t"><span>Envío a {order.ciudad}, {order.estado}</span><span>{order.envio === 0 ? "Gratis" : mxn(order.envio)}</span></div>
                <div className="flex justify-between font-bold text-lg pt-1"><span>{paidWithStripe ? "Total pagado" : "Total pagado (simulado)"}</span><span>{mxn(order.total)}</span></div>
              </div>
              <p className="text-xs opacity-60 mt-4">
                {paidWithStripe
                  ? "Pagado con Stripe en modo prueba: sin cargos reales."
                  : "Pago simulado: en esta demo no se realizó ningún cargo real."}
              </p>
              {receipt === "sending" && (
                <p className="text-xs opacity-70 mt-2">✉️ Enviando comprobante a {order.email}…</p>
              )}
              {receipt === "sent" && (
                <p className="text-xs opacity-70 mt-2">✉️ Comprobante enviado a {order.email}.</p>
              )}
              {receipt === "error" && (
                <p className="text-xs opacity-70 mt-2">No se pudo enviar el comprobante por correo.</p>
              )}
              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <button onClick={() => go("catalogo")} className="px-5 py-2.5 rounded-xl font-bold text-white" style={{ backgroundColor: paleta.marca }}>
                  Seguir comprando
                </button>
                <button onClick={onReset} className="px-5 py-2.5 rounded-xl font-bold border" style={{ borderColor: paleta.marca, color: paleta.marca }}>
                  Crear otra tienda
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t py-4 text-center text-xs opacity-60" style={{ borderColor: paleta.acento + "55" }}>
        {diseno.nombreTienda} · Tienda creada con agentes en el Deskathon 2026 · Precios en MXN · {stripeConfigured ? "Pagos de prueba con Stripe · Sin cargos reales" : "Demo sin pagos reales"}
      </footer>
    </div>
  );
}

function ProductCard({
  product,
  paleta,
  onOpen,
  onAdd,
}: {
  product: Product;
  paleta: Store["diseno"]["paleta"];
  onOpen: (p: Product) => void;
  onAdd: (p: Product, qty: number) => void;
}) {
  return (
    <article className="rounded-2xl overflow-hidden border" style={{ backgroundColor: paleta.superficie, borderColor: paleta.acento + "44" }}>
      <button onClick={() => onOpen(product)} className="w-full text-left">
        <div className="flex items-center justify-center text-7xl py-8" style={{ backgroundColor: paleta.fondo }} aria-hidden>
          {product.emoji}
        </div>
        <div className="p-4">
          <h3 className="font-bold leading-snug">{product.nombre}</h3>
          <p className="text-sm opacity-70 mt-1 line-clamp-2">{product.descripcion}</p>
          <p className="text-xl font-bold mt-2" style={{ color: paleta.marca }}>{mxn(product.precio)}</p>
          <p className="text-xs mt-1">
            {product.stock > 0 ? (
              <span>{product.stock} en stock</span>
            ) : (
              <span className="text-red-600 font-semibold">Sin stock</span>
            )}
            {product.stock > 0 && product.stock <= 5 && <span className="font-bold text-amber-700"> · ¡Quedan {product.stock}!</span>}
          </p>
        </div>
      </button>
      <div className="px-4 pb-4">
        <button
          disabled={product.stock <= 0}
          onClick={() => onAdd(product, 1)}
          className="w-full px-4 py-2.5 rounded-xl font-bold text-white disabled:opacity-40"
          style={{ backgroundColor: paleta.marca }}
        >
          Agregar al carrito
        </button>
      </div>
    </article>
  );
}

function CheckoutForm({
  paleta,
  cart,
  subtotal,
  envio,
  total,
  stripeConfigured,
  onStripePay,
  onBack,
  onConfirm,
}: {
  paleta: Store["diseno"]["paleta"];
  cart: CartItem[];
  subtotal: number;
  envio: number;
  total: number;
  stripeConfigured: boolean;
  onStripePay: (o: Order) => void;
  onBack: () => void;
  onConfirm: (o: Order) => void;
}) {
  const [form, setForm] = useState({
    nombre: "", email: "", telefono: "", direccion: "", ciudad: "", estado: "", cp: "",
    tarjetaNombre: "", tarjetaNumero: "", expiracion: "", cvc: "",
  });
  const [errores, setErrores] = useState<string[]>([]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (form.nombre.trim().length < 3) errs.push("Escribe tu nombre completo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.push("Escribe un correo válido.");
    if (form.direccion.trim().length < 5) errs.push("Escribe tu dirección completa.");
    if (form.ciudad.trim().length < 2) errs.push("Escribe tu ciudad.");
    if (form.estado.trim().length < 2) errs.push("Escribe tu estado.");
    if (!/^\d{5}$/.test(form.cp)) errs.push("El código postal debe tener 5 dígitos.");
    if (!stripeConfigured) {
      if (form.tarjetaNombre.trim().length < 3) errs.push("Escribe el nombre en la tarjeta.");
      if (!/^\d{16}$/.test(form.tarjetaNumero.replace(/\s/g, ""))) errs.push("El número de tarjeta debe tener 16 dígitos.");
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.expiracion)) errs.push("La expiración debe ser MM/AA.");
      if (!/^\d{3}$/.test(form.cvc)) errs.push("El CVC debe tener 3 dígitos.");
    }
    setErrores(errs);
    if (errs.length > 0) return;
    const numero = `TM-${Math.floor(100000 + Math.random() * 900000)}`;
    const order: Order = {
      numero,
      fecha: new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }),
      nombre: form.nombre.trim(),
      email: form.email.trim(),
      direccion: form.direccion.trim(),
      ciudad: form.ciudad.trim(),
      estado: form.estado.trim(),
      cp: form.cp,
      items: cart,
      subtotal,
      envio,
      total,
    };
    // Con Stripe se paga en la página segura de Stripe; sin él, pago simulado.
    if (stripeConfigured) onStripePay(order);
    else onConfirm(order);
  }

  const inputCls = "w-full px-3 py-2.5 rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2";
  const labelCls = "block text-sm font-semibold mb-1";

  return (
    <section>
      <button onClick={onBack} className="text-sm font-semibold underline underline-offset-2">← Volver al carrito</button>
      <h1 className="text-3xl font-bold mt-2">Checkout</h1>
      <p className="opacity-70 mt-1">
        {stripeConfigured
          ? "Pago con Stripe en modo prueba — sin cargos reales."
          : "Pago simulado — no se realiza ningún cargo real."}
      </p>

      {cart.length === 0 ? (
        <div className="rounded-2xl p-8 mt-6 text-center" style={{ backgroundColor: paleta.superficie }}>
          <p className="font-bold text-lg">Tu carrito está vacío</p>
          <p className="opacity-70">Agrega productos antes de pagar.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="grid lg:grid-cols-[1fr_320px] gap-6 mt-6">
          <div className="space-y-6">
            {errores.length > 0 && (
              <div className="rounded-2xl p-4 bg-red-50 text-red-800 border border-red-200">
                <p className="font-bold">Revisa estos campos:</p>
                <ul className="list-disc pl-5 mt-1 text-sm">
                  {errores.map((e) => <li key={e}>{e}</li>)}
                </ul>
              </div>
            )}
            <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
              <h2 className="font-bold text-lg mb-4">1 · Tus datos</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls} htmlFor="co-nombre">Nombre completo *</label>
                  <input id="co-nombre" className={inputCls} value={form.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder="Ana López" autoComplete="name" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-email">Correo *</label>
                  <input id="co-email" type="email" className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="ana@correo.com" autoComplete="email" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-tel">Teléfono (opcional)</label>
                  <input id="co-tel" type="tel" className={inputCls} value={form.telefono} onChange={(e) => set("telefono", e.target.value)} placeholder="33 1234 5678" autoComplete="tel" />
                </div>
              </div>
            </div>
            <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
              <h2 className="font-bold text-lg mb-4">2 · Dirección de envío</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="co-dir">Calle y número *</label>
                  <input id="co-dir" className={inputCls} value={form.direccion} onChange={(e) => set("direccion", e.target.value)} placeholder="Moctezuma 732, Col. Florida" autoComplete="street-address" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-ciudad">Ciudad *</label>
                  <input id="co-ciudad" className={inputCls} value={form.ciudad} onChange={(e) => set("ciudad", e.target.value)} placeholder="Ocotlán" autoComplete="address-level2" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-estado">Estado *</label>
                  <input id="co-estado" className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)} placeholder="Jalisco" autoComplete="address-level1" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-cp">Código postal *</label>
                  <input id="co-cp" className={inputCls} value={form.cp} onChange={(e) => set("cp", e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="47820" inputMode="numeric" autoComplete="postal-code" />
                </div>
              </div>
            </div>
            <div className="rounded-2xl p-5" style={{ backgroundColor: paleta.superficie }}>
              {stripeConfigured ? (
                <>
                  <h2 className="font-bold text-lg mb-1">3 · Pago con Stripe (modo prueba)</h2>
                  <p className="text-sm opacity-80">
                    Al confirmar te llevamos a la página segura de Stripe. Usa la tarjeta de
                    prueba <span className="font-mono font-bold">4242 4242 4242 4242</span>,
                    cualquier fecha futura y cualquier CVC. No se cobra nada real.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-bold text-lg mb-1">3 · Pago (simulado)</h2>
                  <p className="text-xs opacity-70 mb-4">Demo: usa cualquier número de 16 dígitos, por ejemplo 4242 4242 4242 4242. No se cobra nada.</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="co-tnom">Nombre en la tarjeta *</label>
                  <input id="co-tnom" className={inputCls} value={form.tarjetaNombre} onChange={(e) => set("tarjetaNombre", e.target.value)} placeholder="ANA LOPEZ" autoComplete="cc-name" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="co-tnum">Número de tarjeta *</label>
                  <input id="co-tnum" className={inputCls} value={form.tarjetaNumero} onChange={(e) => set("tarjetaNumero", e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 "))} placeholder="4242 4242 4242 4242" inputMode="numeric" autoComplete="cc-number" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-exp">Expiración (MM/AA) *</label>
                  <input id="co-exp" className={inputCls} value={form.expiracion} onChange={(e) => set("expiracion", e.target.value.replace(/[^\d/]/g, "").slice(0, 5))} placeholder="12/28" inputMode="numeric" autoComplete="cc-exp" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="co-cvc">CVC *</label>
                  <input id="co-cvc" className={inputCls} value={form.cvc} onChange={(e) => set("cvc", e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="123" inputMode="numeric" autoComplete="cc-csc" />
                </div>
              </div>
                </>
              )}
            </div>
          </div>

          <aside className="rounded-2xl p-5 h-fit" style={{ backgroundColor: paleta.superficie }}>
            <h2 className="font-bold text-lg">Tu pedido</h2>
            <div className="space-y-1 mt-3 text-sm">
              {cart.map((i) => (
                <div key={i.sku} className="flex justify-between"><span>{i.emoji} {i.nombre} × {i.cantidad}</span><span>{mxn(i.precio * i.cantidad)}</span></div>
              ))}
            </div>
            <div className="flex justify-between mt-3 pt-3 border-t text-sm"><span>Subtotal</span><span>{mxn(subtotal)}</span></div>
            <div className="flex justify-between mt-1 text-sm"><span>Envío</span><span>{envio === 0 ? "Gratis" : mxn(envio)}</span></div>
            <div className="flex justify-between mt-3 pt-3 border-t font-bold text-lg"><span>Total</span><span>{mxn(total)}</span></div>
            <button type="submit" className="w-full mt-4 px-5 py-3 rounded-xl font-bold text-white" style={{ backgroundColor: paleta.marca }}>
              {stripeConfigured ? `Pagar con Stripe · ${mxn(total)}` : `Confirmar pedido · ${mxn(total)}`}
            </button>
            <p className="text-xs opacity-60 mt-2 text-center">
              {stripeConfigured
                ? "Modo prueba de Stripe. Sin cargos reales."
                : "Pago simulado. No se realiza ningún cargo real."}
            </p>
          </aside>
        </form>
      )}
    </section>
  );
}
