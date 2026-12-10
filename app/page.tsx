"use client";

import { useEffect, useState } from "react";
import type { Brief, Store, StyleId } from "../lib/types";
import { STYLE_LABELS } from "../lib/types";
import { parseBrief } from "../lib/agents";
import WorkflowPanel from "../components/WorkflowPanel";
import Storefront from "../components/Storefront";

type Phase = "brief" | "workflow" | "store";

// La tienda se guarda en localStorage: al volver de Stripe (que recarga
// la página) la tienda sigue ahí y se puede mostrar la confirmación.
const STORE_KEY = "tienda-en-minutos:tienda:v1";

const EJEMPLOS = [
  "Café de especialidad de Veracruz, 6 productos, envío a todo México",
  "Ropa básica para hombre y mujer, 8 productos",
  "Skincare natural, 5 productos, envío a todo México",
  "Papelería bonita para estudiantes, 6 productos",
];

const ESTILOS: Array<{ id: StyleId; descripcion: string; muestra: string[] }> = [
  { id: "moderno", descripcion: "Limpio y directo, acento índigo", muestra: ["#0F172A", "#4F46E5", "#F59E0B"] },
  { id: "rustico", descripcion: "Cálido, tonos tierra, serif", muestra: ["#3B2F2F", "#92400E", "#FAF3E7"] },
  { id: "minimalista", descripcion: "Blanco y negro, sin ruido", muestra: ["#111111", "#6B7280", "#FFFFFF"] },
];

const AGENTES_RESUMEN = [
  { icono: "📋", nombre: "Brief", texto: "Tu pedido, en un brief claro" },
  { icono: "📦", nombre: "Catálogo", texto: "Productos, precios y stock" },
  { icono: "🎨", nombre: "Diseño", texto: "Nombre, paleta y tipografía" },
  { icono: "🏗️", nombre: "Constructor", texto: "Arma toda la tienda" },
  { icono: "✅", nombre: "Revisión", texto: "Verifica y corrige" },
];

export default function Home() {
  const [phase, setPhase] = useState<Phase>("brief");
  const [texto, setTexto] = useState("");
  const [estilo, setEstilo] = useState<StyleId>("moderno");
  const [error, setError] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [store, setStore] = useState<Store | null>(null);

  // Restaurar la tienda guardada (p. ej. al volver de pagar con Stripe).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        setStore(JSON.parse(raw) as Store);
        setPhase("store");
      }
    } catch {
      // Tienda guardada corrupta: se empieza de cero.
    }
  }, []);

  function crearTienda(e: React.FormEvent) {
    e.preventDefault();
    if (texto.trim().length < 10) {
      setError("Cuéntame un poco más: ¿qué quieres vender? Por ejemplo: «café de especialidad de Veracruz, 6 productos».");
      return;
    }
    setError("");
    setBrief(parseBrief(texto));
    setPhase("workflow");
    window.scrollTo({ top: 0 });
  }

  function reset() {
    try {
      window.localStorage.removeItem("tienda-en-minutos:carrito:v1");
      window.localStorage.removeItem(STORE_KEY);
      window.localStorage.removeItem("tienda-en-minutos:pedido-pendiente:v1");
    } catch {
      // Sin almacenamiento: no hay nada que limpiar.
    }
    setStore(null);
    setBrief(null);
    setTexto("");
    setPhase("brief");
    window.scrollTo({ top: 0 });
  }

  if (phase === "workflow" && brief) {
    return (
      <div className="min-h-screen bg-slate-100 py-10 px-4">
        <WorkflowPanel
          brief={brief}
          estilo={estilo}
          onDone={(s) => {
            try {
              window.localStorage.setItem(STORE_KEY, JSON.stringify(s));
            } catch {
              // Sin almacenamiento: la tienda solo vive en memoria.
            }
            setStore(s);
            setPhase("store");
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  if (phase === "store" && store) {
    return <Storefront store={store} onReset={reset} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <span className="text-2xl" aria-hidden>🛍️</span>
          <div>
            <p className="font-bold text-lg leading-none">Tienda en minutos</p>
            <p className="text-xs text-slate-500">Del pedido a tu tienda completa, con agentes</p>
          </div>
          <span className="ml-auto text-xs font-bold px-3 py-1 rounded-full bg-violet-100 text-violet-800">
            Deskathon 2026 · Guadalajara
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <section className="text-center">
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
            Pide tu tienda en lenguaje normal.
            <span className="block text-violet-700">Los agentes hacen el resto.</span>
          </h1>
          <p className="mt-3 text-lg text-slate-600 max-w-2xl mx-auto">
            Describe qué quieres vender y en minutos tienes una tienda real: catálogo,
            carrito, checkout y confirmación de pedido. Sin escribir código y sin chats.
          </p>
        </section>

        <form onSubmit={crearTienda} className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 mt-8">
          <label htmlFor="pedido" className="block font-bold text-lg">
            ¿Qué quieres vender?
          </label>
          <textarea
            id="pedido"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={3}
            placeholder="Ejemplo: café de especialidad de Veracruz, 6 productos, envío a todo México"
            className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-600 text-base"
          />
          <div className="flex flex-wrap gap-2 mt-3">
            {EJEMPLOS.map((ej) => (
              <button
                key={ej}
                type="button"
                onClick={() => setTexto(ej)}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-violet-100 text-slate-700 hover:text-violet-800 font-semibold"
              >
                {ej}
              </button>
            ))}
          </div>

          <p className="font-bold text-lg mt-8 mb-3">Elige un estilo</p>
          <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Estilo de la tienda">
            {ESTILOS.map((e) => (
              <button
                key={e.id}
                type="button"
                role="radio"
                aria-checked={estilo === e.id}
                onClick={() => setEstilo(e.id)}
                className={`rounded-2xl border-2 p-4 text-left transition-colors ${
                  estilo === e.id ? "border-violet-600 bg-violet-50" : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className="flex gap-1.5 mb-2" aria-hidden>
                  {e.muestra.map((c) => (
                    <span key={c} className="inline-block w-6 h-6 rounded-full border border-slate-300" style={{ backgroundColor: c }} />
                  ))}
                </span>
                <span className="font-bold block">{STYLE_LABELS[e.id]}</span>
                <span className="text-sm text-slate-600">{e.descripcion}</span>
              </button>
            ))}
          </div>

          {error && (
            <p className="mt-4 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
          )}

          <button
            type="submit"
            className="w-full mt-8 px-6 py-4 rounded-2xl bg-violet-700 hover:bg-violet-800 text-white text-lg font-bold"
          >
            Crear mi tienda →
          </button>
          <p className="text-center text-xs text-slate-500 mt-3">
            Demo del Deskathon 2026 · Pagos de prueba con Stripe, sin cargos reales
          </p>
        </form>

        <section className="mt-10">
          <h2 className="font-bold text-lg text-center">Así trabajan los 5 agentes</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
            {AGENTES_RESUMEN.map((a) => (
              <div key={a.nombre} className="bg-white rounded-2xl p-4 text-center border border-slate-200">
                <p className="text-2xl" aria-hidden>{a.icono}</p>
                <p className="font-bold text-sm mt-1">{a.nombre}</p>
                <p className="text-xs text-slate-600 mt-1">{a.texto}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-slate-500 mt-4">
            Tú pides algo y recibes el resultado terminado: una tienda que se puede usar de verdad.
          </p>
        </section>
      </main>

      <footer className="py-6 text-center text-xs text-slate-500">
        Tienda en minutos · Deskathon 2026 · Equipo: Adrián Rosas + Muse · Precios en MXN
      </footer>
    </div>
  );
}
