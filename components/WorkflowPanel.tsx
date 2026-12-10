"use client";

import { useEffect, useRef, useState } from "react";
import type { Brief, CheckResult, Store, StyleId } from "../lib/types";
import { CATEGORY_LABELS, STYLE_LABELS } from "../lib/types";
import {
  buildStore,
  generateCatalog,
  generateDesign,
  runChecks,
  STORE_VIEWS,
} from "../lib/agents";

interface AgentDef {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
}

const AGENTS: AgentDef[] = [
  { id: "brief", nombre: "Agente Brief", descripcion: "Convierte tu pedido en un brief estructurado", icono: "📋" },
  { id: "catalogo", nombre: "Agente Catálogo", descripcion: "Genera el catálogo con precios, SKUs y stock", icono: "📦" },
  { id: "diseno", nombre: "Agente Diseño", descripcion: "Define nombre, paleta, tipografía y texto", icono: "🎨" },
  { id: "constructor", nombre: "Agente Constructor", descripcion: "Arma la tienda: inicio, catálogo, carrito y checkout", icono: "🏗️" },
  { id: "revision", nombre: "Agente Revisión", descripcion: "Verifica precios, stock y el flujo de checkout", icono: "✅" },
];

type AgentStatus = "pendiente" | "trabajando" | "listo";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function WorkflowPanel({
  brief,
  estilo,
  onDone,
}: {
  brief: Brief;
  estilo: StyleId;
  onDone: (store: Store) => void;
}) {
  const [active, setActive] = useState(0);
  const [statuses, setStatuses] = useState<AgentStatus[]>(["trabajando", "pendiente", "pendiente", "pendiente", "pendiente"]);
  const [logs, setLogs] = useState<string[][]>([[], [], [], [], []]);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [finalStore, setFinalStore] = useState<Store | null>(null);
  const [done, setDone] = useState(false);
  const startedRef = useRef(false);
  const skipRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const pushLog = (agentIdx: number, line: string) =>
      setLogs((prev) => {
        const next = prev.map((l) => [...l]);
        next[agentIdx] = [...next[agentIdx], line];
        return next;
      });
    const markDone = (agentIdx: number) =>
      setStatuses((prev) => {
        const next = [...prev];
        next[agentIdx] = "listo";
        return next;
      });
    const wait = async (ms: number) => {
      if (skipRef.current) return;
      await sleep(ms);
    };

    (async () => {
      // Agente 1 — Brief
      setActive(0);
      await wait(300);
      pushLog(0, "Leyendo tu pedido…");
      await wait(380);
      pushLog(0, `Categoría detectada: ${CATEGORY_LABELS[brief.categoria]}`);
      await wait(380);
      pushLog(0, `Productos solicitados: ${brief.numProductos}`);
      await wait(380);
      pushLog(0, `Envíos: ${brief.envios}`);
      await wait(300);
      markDone(0);

      // Agente 2 — Catálogo
      setActive(1);
      setStatuses((p) => { const n = [...p]; n[1] = "trabajando"; return n; });
      const catalogo = generateCatalog(brief);
      await wait(300);
      pushLog(1, "Seleccionando catálogo semilla…");
      await wait(380);
      pushLog(1, `Generando ${catalogo.length} productos…`);
      await wait(380);
      pushLog(1, "Asignando precios en MXN, SKUs y stock…");
      await wait(300);
      markDone(1);

      // Agente 3 — Diseño
      setActive(2);
      setStatuses((p) => { const n = [...p]; n[2] = "trabajando"; return n; });
      const diseno = generateDesign(brief, estilo);
      await wait(300);
      pushLog(2, `Definiendo nombre: ${diseno.nombreTienda}`);
      await wait(380);
      pushLog(2, `Paleta ${STYLE_LABELS[estilo]} aplicada`);
      await wait(380);
      pushLog(2, "Tipografía y texto principal listos");
      await wait(300);
      markDone(2);

      // Agente 4 — Constructor
      setActive(3);
      setStatuses((p) => { const n = [...p]; n[3] = "trabajando"; return n; });
      const store = buildStore(brief, estilo);
      for (const vista of STORE_VIEWS) {
        pushLog(3, `Armando ${vista}…`);
        await wait(320);
      }
      markDone(3);

      // Agente 5 — Revisión
      setActive(4);
      setStatuses((p) => { const n = [...p]; n[4] = "trabajando"; return n; });
      const { checks: revision, store: storeFinal } = runChecks(store);
      setChecks(revision);
      for (const check of revision) {
        pushLog(4, `${check.ok ? "✓" : "⚠"} ${check.nombre} — ${check.detalle}`);
        if (check.corregido) {
          await wait(200);
          pushLog(4, `  ↳ Corregido: ${check.corregido}`);
        }
        await wait(300);
      }
      markDone(4);
      setFinalStore(storeFinal);
      setDone(true);
    })();
  }, [brief, estilo]);

  const catalogoPreview = generateCatalog(brief);
  const disenoPreview = generateDesign(brief, estilo);
  const checksOk = checks.filter((c) => c.ok).length;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="rounded-2xl bg-slate-950 text-slate-100 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold">Workflow en curso</h2>
            <p className="text-sm text-slate-400">
              5 agentes trabajando sobre tu pedido — no es un chat, es un workflow.
            </p>
          </div>
          <span className="text-sm font-mono text-slate-300">
            {statuses.filter((s) => s === "listo").length}/5 listos
          </span>
        </div>

        <div className="h-2 bg-slate-800">
          <div
            className="h-2 bg-emerald-500 transition-all duration-500"
            style={{ width: `${(statuses.filter((s) => s === "listo").length / 5) * 100}%` }}
          />
        </div>

        <div className="p-5 space-y-4">
          {AGENTS.map((agent, i) => {
            const status = statuses[i];
            return (
              <div
                key={agent.id}
                className={`rounded-xl border p-4 transition-colors ${
                  status === "trabajando"
                    ? "border-emerald-500/60 bg-slate-900"
                    : status === "listo"
                      ? "border-slate-700 bg-slate-900/60"
                      : "border-slate-800 bg-transparent opacity-60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl" aria-hidden>{agent.icono}</span>
                  <div className="flex-1">
                    <p className="font-semibold">
                      {agent.nombre}
                      <span className="ml-2 text-xs font-normal text-slate-400">{agent.descripcion}</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      status === "listo"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : status === "trabajando"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {status === "listo" ? "✓ Listo" : status === "trabajando" ? "● Trabajando…" : "○ Pendiente"}
                  </span>
                </div>

                {logs[i].length > 0 && (
                  <ul className="mt-3 space-y-1 font-mono text-[13px] text-slate-300">
                    {logs[i].map((line, j) => (
                      <li key={j}>› {line}</li>
                    ))}
                    {status === "trabajando" && <li className="animate-pulse">▍</li>}
                  </ul>
                )}

                {status === "listo" && i === 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-1 rounded-full bg-slate-800">Negocio: {brief.negocio}</span>
                    <span className="px-2 py-1 rounded-full bg-slate-800">Categoría: {CATEGORY_LABELS[brief.categoria]}</span>
                    <span className="px-2 py-1 rounded-full bg-slate-800">{brief.numProductos} productos</span>
                    <span className="px-2 py-1 rounded-full bg-slate-800">{brief.envios}</span>
                  </div>
                )}
                {status === "listo" && i === 1 && (
                  <p className="mt-3 text-sm text-slate-300">
                    {catalogoPreview.length} productos generados:{" "}
                    {catalogoPreview.slice(0, 3).map((p) => p.nombre).join(" · ")}
                    {catalogoPreview.length > 3 ? " · …" : ""}
                  </p>
                )}
                {status === "listo" && i === 2 && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-300">
                    <span className="font-semibold text-slate-100">{disenoPreview.nombreTienda}</span>
                    <span className="flex gap-1" aria-label="Paleta">
                      {Object.values(disenoPreview.paleta).map((c) => (
                        <span key={c} className="inline-block w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: c }} />
                      ))}
                    </span>
                    <span className="text-slate-400">Tipografía {disenoPreview.tipografia === "serif" ? "serif" : "sans"}</span>
                  </div>
                )}
                {status === "listo" && i === 3 && (
                  <p className="mt-3 text-sm text-slate-300">{STORE_VIEWS.length} vistas listas: {STORE_VIEWS.join(" · ")}</p>
                )}
                {status === "listo" && i === 4 && checks.length > 0 && (
                  <p className="mt-3 text-sm text-slate-300">
                    {checksOk}/{checks.length} verificaciones pasaron
                    {checks.some((c) => c.corregido) ? " — se aplicaron correcciones automáticas." : "."}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-5 pb-5 flex items-center justify-between gap-3">
          {!done ? (
            <button
              onClick={() => { skipRef.current = true; }}
              className="text-sm text-slate-400 underline underline-offset-2 hover:text-slate-200"
            >
              Saltar animación
            </button>
          ) : (
            <span className="text-sm text-emerald-300 font-semibold">✓ Tu tienda está lista</span>
          )}
          {done && finalStore && (
            <button
              onClick={() => onDoneRef.current(finalStore)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400"
            >
              Ver mi tienda →
            </button>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500 mt-3">
        {done ? "Workflow completado." : `Trabajando: ${AGENTS[active].nombre}…`}
      </p>
    </div>
  );
}
