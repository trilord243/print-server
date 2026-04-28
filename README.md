# Zebra Cloud Print

App Next.js (App Router + TS + Tailwind v4) para enviar comandos ZPL a una impresora Zebra enrolada en Zebra Data Services / Savanna, sin servidor local de impresión.

## Cómo funciona

```
[Browser] → POST /api/print → [Servidor Next.js] → POST api.zebra.com/v2/devices/printers/send → [Impresora vía Weblink]
```

La API key vive sólo en el servidor (`.env.local`), nunca llega al navegador.

## Setup

```bash
npm install
cp .env.local.example .env.local   # rellena ZEBRA_API_KEY y ZEBRA_DEFAULT_SN
npm run dev                        # http://localhost:3000
```

### Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `ZEBRA_API_KEY` | sí | Consumer Key de tu app en developer.zebra.com (Apps → View Details) |
| `ZEBRA_DEFAULT_SN` | no | Serial number precargado en el formulario |
| `ZEBRA_TENANT` | no | Tenant header — sólo si tu plan lo exige |

## Requisitos previos

1. Cuenta en https://developer.zebra.com
2. App creada con producto **Send File To Printer (Free)** habilitado y aprobado
3. Impresora **Print DNA / Link-OS** enrolada en *My Devices* mediante el JSON Weblink que apunta a `https://savanna-device.zpc.zebra.com/weblink/connect?r=<enrollment_code>`

## Uso

- Botones de **Comandos rápidos**: `~JL` (feed), `~JA` (cancel), `~JR` (reset), `~JC` (calibrar), `~PP` (pause), `~HS` (status).
- **Plantillas** de etiqueta listas: Hola Mundo, Code128, QR.
- **Editor ZPL**: pega cualquier ZPL/SGD/CPCL.
- **Historial** y **última respuesta** con tiempo y bytes.

Límite del SendFileToPrinter API: 10 MB por archivo.

## Despliegue

Funciona tal cual en Vercel/Netlify/Node. Recuerda agregar `ZEBRA_API_KEY` como variable de entorno secreta del proyecto.
