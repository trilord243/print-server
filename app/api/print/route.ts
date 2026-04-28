import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ZEBRA_ENDPOINT = "https://api.zebra.com/v2/devices/printers/send";

type PrintBody = {
  sn?: string;
  zpl?: string;
};

export async function POST(req: NextRequest) {
  const apikey = process.env.ZEBRA_API_KEY;
  const tenant = process.env.ZEBRA_TENANT;
  const defaultSn = process.env.ZEBRA_DEFAULT_SN;

  if (!apikey) {
    return NextResponse.json(
      { ok: false, error: "Falta ZEBRA_API_KEY en .env.local del servidor." },
      { status: 500 }
    );
  }

  let body: PrintBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido." }, { status: 400 });
  }

  const sn = (body.sn || defaultSn || "").trim();
  const zpl = (body.zpl || "").trim();

  if (!sn) return NextResponse.json({ ok: false, error: "Falta serial number (sn)." }, { status: 400 });
  if (!zpl) return NextResponse.json({ ok: false, error: "ZPL vacío." }, { status: 400 });
  if (zpl.length > 9_500_000) {
    return NextResponse.json(
      { ok: false, error: "ZPL excede el límite de ~10 MB del SendFileToPrinter API." },
      { status: 413 }
    );
  }

  const form = new FormData();
  form.append("sn", sn);
  form.append("zpl_file", new Blob([zpl], { type: "application/octet-stream" }), "command.zpl");

  const headers: Record<string, string> = { apikey };
  if (tenant) headers.tenant = tenant;

  const started = Date.now();
  let upstream: Response;
  try {
    upstream = await fetch(ZEBRA_ENDPOINT, { method: "POST", headers, body: form });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: `No se pudo contactar api.zebra.com: ${(err as Error).message}` },
      { status: 502 }
    );
  }

  const elapsedMs = Date.now() - started;
  const text = await upstream.text();
  let parsed: unknown = null;
  try { parsed = JSON.parse(text); } catch { /* keep as text */ }

  return NextResponse.json(
    {
      ok: upstream.ok,
      status: upstream.status,
      elapsedMs,
      sn,
      zplBytes: zpl.length,
      response: parsed ?? text,
    },
    { status: upstream.ok ? 200 : 502 }
  );
}
