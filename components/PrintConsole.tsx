"use client";

import { useCallback, useMemo, useState } from "react";

type Preset = {
  id: string;
  label: string;
  description: string;
  zpl: string;
  category: "action" | "label";
};

const PRESETS: Preset[] = [
  { id: "feed",   label: "Feed",            description: "Avanza una etiqueta", zpl: "~JL",                     category: "action" },
  { id: "cancel", label: "Cancelar",        description: "Cancela trabajos pendientes", zpl: "~JA",            category: "action" },
  { id: "calib",  label: "Calibrar",        description: "Calibración del sensor de medio", zpl: "~JC",        category: "action" },
  { id: "reset",  label: "Reset",           description: "Reinicia la impresora", zpl: "~JR",                  category: "action" },
  { id: "pause",  label: "Pausar / reanudar", description: "Toggle del botón pause", zpl: "~PP",               category: "action" },
  { id: "status", label: "Host status",     description: "Pide status (~HS)", zpl: "~HS",                      category: "action" },
  {
    id: "hello",
    label: "Etiqueta Hola Mundo",
    description: "Texto de prueba 4x2 in",
    category: "label",
    zpl: `^XA
^CF0,50
^FO50,50^FDHola desde la nube^FS
^CF0,30
^FO50,120^FDZebra Data Services OK^FS
^FO50,170^FDsn: ${"{SN}"}^FS
^XZ`,
  },
  {
    id: "barcode",
    label: "Código de barras 128",
    description: "Code128 con texto humano",
    category: "label",
    zpl: `^XA
^FO40,40^A0N,30,30^FDOrden 8842^FS
^FO40,90^BY3
^BCN,120,Y,N,N
^FD8842-AB-2026^FS
^XZ`,
  },
  {
    id: "qr",
    label: "QR code",
    description: "QR de 200x200 con URL",
    category: "label",
    zpl: `^XA
^FO40,40^A0N,30,30^FDEscanea para abrir^FS
^FO40,90^BQN,2,8
^FDLA,https://symtechven.com^FS
^XZ`,
  },
];

type HistoryItem = {
  ts: number;
  sn: string;
  zplFirstLine: string;
  zplBytes: number;
  ok: boolean;
  status: number;
  elapsedMs: number;
  response: unknown;
};

type ApiResult = {
  ok: boolean;
  status?: number;
  elapsedMs?: number;
  sn?: string;
  zplBytes?: number;
  response?: unknown;
  error?: string;
};

export default function PrintConsole({
  defaultSn,
  hasKey,
}: {
  defaultSn: string;
  hasKey: boolean;
}) {
  const [sn, setSn] = useState(defaultSn);
  const [zpl, setZpl] = useState<string>("~JL");
  const [selectedId, setSelectedId] = useState<string>("feed");
  const [sending, setSending] = useState(false);
  const [last, setLast] = useState<ApiResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const applyPreset = useCallback((p: Preset) => {
    setSelectedId(p.id);
    setZpl(p.zpl.replaceAll("{SN}", sn || "—"));
  }, [sn]);

  const send = useCallback(async () => {
    if (!sn.trim() || !zpl.trim()) return;
    setSending(true);
    setLast(null);
    try {
      const res = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sn: sn.trim(), zpl }),
      });
      const data: ApiResult = await res.json();
      setLast(data);
      setHistory((h) => [
        {
          ts: Date.now(),
          sn: sn.trim(),
          zplFirstLine: zpl.split("\n")[0].slice(0, 60),
          zplBytes: zpl.length,
          ok: data.ok,
          status: data.status ?? res.status,
          elapsedMs: data.elapsedMs ?? 0,
          response: data.response ?? data.error,
        },
        ...h,
      ].slice(0, 12));
    } catch (e) {
      setLast({ ok: false, error: (e as Error).message });
    } finally {
      setSending(false);
    }
  }, [sn, zpl]);

  const lastBadge = useMemo(() => {
    if (sending) return { color: "info", text: "Enviando…" };
    if (!last) return { color: "muted", text: "Listo" };
    if (last.ok) return { color: "success", text: `OK · ${last.status ?? "—"}` };
    return { color: "error", text: `Error · ${last.status ?? "—"}` };
  }, [last, sending]);

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <Header hasKey={hasKey} />

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left column */}
          <section className="lg:col-span-3 space-y-6">
            <Panel title="Comandos rápidos" subtitle="Acciones SGD/ZPL listas para enviar">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PRESETS.filter((p) => p.category === "action").map((p) => (
                  <PresetButton
                    key={p.id}
                    preset={p}
                    selected={selectedId === p.id}
                    onClick={() => applyPreset(p)}
                  />
                ))}
              </div>
              <div className="mt-4 text-xs text-[color:var(--color-fg-muted)]">
                Plantillas con ZPL completo:
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PRESETS.filter((p) => p.category === "label").map((p) => (
                  <PresetButton
                    key={p.id}
                    preset={p}
                    selected={selectedId === p.id}
                    onClick={() => applyPreset(p)}
                  />
                ))}
              </div>
            </Panel>

            <Panel
              title="ZPL"
              subtitle={`${zpl.length} bytes · línea(s): ${zpl.split("\n").length}`}
              right={
                <button
                  onClick={() => { setZpl(""); setSelectedId(""); }}
                  className="text-xs text-[color:var(--color-fg-muted)] hover:text-[color:var(--color-fg)]"
                >
                  Limpiar
                </button>
              }
            >
              <textarea
                value={zpl}
                onChange={(e) => { setZpl(e.target.value); setSelectedId(""); }}
                spellCheck={false}
                className="mono scrollbar h-72 w-full resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-panel-2)] p-3 text-sm leading-relaxed text-[color:var(--color-fg)] outline-none focus:border-[color:var(--color-accent)]"
                placeholder="^XA ... ^XZ  o  ~JL  o  ! U1 setvar ..."
              />
            </Panel>
          </section>

          {/* Right column */}
          <aside className="lg:col-span-2 space-y-6">
            <Panel title="Destino" subtitle="Impresora Zebra enrolada en Data Services">
              <label className="block text-xs uppercase tracking-wide text-[color:var(--color-fg-muted)]">
                Serial Number
              </label>
              <input
                value={sn}
                onChange={(e) => setSn(e.target.value)}
                placeholder="71J201000338"
                className="mono mt-1.5 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-panel-2)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-accent)]"
              />
              <button
                onClick={send}
                disabled={sending || !sn.trim() || !zpl.trim() || !hasKey}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[color:var(--color-accent)] px-4 py-3 text-sm font-semibold text-[color:var(--color-accent-fg)] transition disabled:cursor-not-allowed disabled:opacity-40 hover:brightness-110"
              >
                {sending ? (
                  <>
                    <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-current" />
                    Enviando…
                  </>
                ) : (
                  <>Enviar a {sn || "—"}</>
                )}
              </button>
              {!hasKey && (
                <p className="mt-3 text-xs text-[color:var(--color-error)]">
                  ZEBRA_API_KEY no está configurada en el servidor (.env.local).
                </p>
              )}
            </Panel>

            <Panel
              title="Última respuesta"
              right={<StatusPill color={lastBadge.color}>{lastBadge.text}</StatusPill>}
            >
              {!last && !sending && (
                <p className="text-sm text-[color:var(--color-fg-muted)]">
                  Aún no has enviado nada en esta sesión.
                </p>
              )}
              {sending && (
                <p className="text-sm text-[color:var(--color-fg-muted)]">
                  Esperando respuesta de api.zebra.com…
                </p>
              )}
              {last && !sending && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[color:var(--color-fg-muted)]">
                    <span>{last.elapsedMs ? `${last.elapsedMs} ms` : ""}</span>
                    <span>{last.zplBytes ? `${last.zplBytes} bytes` : ""}</span>
                  </div>
                  <pre className="mono scrollbar max-h-48 overflow-auto rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-panel-2)] p-3 text-xs leading-relaxed">
{prettyJSON(last.response ?? last.error ?? "")}
                  </pre>
                </div>
              )}
            </Panel>

            <Panel title="Historial" subtitle={`${history.length} envío(s) en esta sesión`}>
              {history.length === 0 ? (
                <p className="text-sm text-[color:var(--color-fg-muted)]">Sin actividad.</p>
              ) : (
                <ul className="scrollbar max-h-72 divide-y divide-[color:var(--color-border)] overflow-auto">
                  {history.map((h, i) => (
                    <li key={i} className="py-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="mono truncate">{h.zplFirstLine || "(vacío)"}</span>
                        <StatusPill color={h.ok ? "success" : "error"}>
                          {h.status}
                        </StatusPill>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[color:var(--color-fg-muted)]">
                        <span>{new Date(h.ts).toLocaleTimeString()}</span>
                        <span>{h.elapsedMs} ms · {h.zplBytes} B</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </aside>
        </div>

        <Footer />
      </div>
    </main>
  );
}

function Header({ hasKey }: { hasKey: boolean }) {
  return (
    <header className="flex items-center justify-between border-b border-[color:var(--color-border)] pb-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[color:var(--color-accent)] text-[color:var(--color-accent-fg)] font-bold">
          Z
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Zebra Cloud Print</h1>
          <p className="text-xs text-[color:var(--color-fg-muted)]">
            ZPL → Zebra Data Services → Impresora
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            hasKey ? "bg-[color:var(--color-success)]" : "bg-[color:var(--color-error)]"
          }`}
        />
        <span className="text-xs text-[color:var(--color-fg-muted)]">
          {hasKey ? "API key cargada" : "Falta API key"}
        </span>
      </div>
    </header>
  );
}

function Panel({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-panel)] p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[color:var(--color-fg-muted)]">{subtitle}</p>
          )}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function PresetButton({
  preset,
  selected,
  onClick,
}: {
  preset: Preset;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`group rounded-md border px-3 py-2.5 text-left transition ${
        selected
          ? "border-[color:var(--color-accent)] bg-[color:var(--color-accent)]/10"
          : "border-[color:var(--color-border)] bg-[color:var(--color-panel-2)] hover:border-[color:var(--color-border-2)]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{preset.label}</span>
        {preset.category === "action" && (
          <span className="mono text-[10px] text-[color:var(--color-fg-muted)] group-hover:text-[color:var(--color-fg)]">
            {preset.zpl}
          </span>
        )}
      </div>
      <div className="mt-0.5 text-xs text-[color:var(--color-fg-muted)]">
        {preset.description}
      </div>
    </button>
  );
}

function StatusPill({
  color,
  children,
}: {
  color: string;
  children: React.ReactNode;
}) {
  const map: Record<string, string> = {
    success: "bg-[color:var(--color-success)]/15 text-[color:var(--color-success)]",
    error:   "bg-[color:var(--color-error)]/15 text-[color:var(--color-error)]",
    info:    "bg-[color:var(--color-info)]/15 text-[color:var(--color-info)]",
    muted:   "bg-[color:var(--color-border)] text-[color:var(--color-fg-muted)]",
  };
  return (
    <span className={`mono rounded-full px-2 py-0.5 text-[10px] font-medium ${map[color] || map.muted}`}>
      {children}
    </span>
  );
}

function Footer() {
  return (
    <footer className="mt-10 border-t border-[color:var(--color-border)] pt-6 text-xs text-[color:var(--color-fg-muted)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          POST → <code className="mono">api.zebra.com/v2/devices/printers/send</code>
        </div>
        <div>
          La API key se mantiene en el servidor — el browser sólo habla con <code className="mono">/api/print</code>.
        </div>
      </div>
    </footer>
  );
}

function prettyJSON(x: unknown): string {
  if (typeof x === "string") return x;
  try { return JSON.stringify(x, null, 2); } catch { return String(x); }
}
