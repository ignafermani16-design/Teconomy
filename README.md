<div align="center">

<img src="public/favicon.svg" alt="" width="72" height="72">

# Teconomy

**Tus finanzas personales, claras y sin estrés.**

Una app web para anotar gastos e ingresos, ver cuánto dinero tenés y planificar el mes,
pensada para que cualquier persona la entienda desde el primer uso.

[Abrir la app](https://teconomy.gestion-gastos.workers.dev)

![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-1c1c1c?logo=supabase&logoColor=3ecf8e)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-f38020?logo=cloudflare&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalable-5a0fc8?logo=pwa&logoColor=white)

</div>

<p align="center">
  <img src="docs/capturas/inicio.png" alt="Pantalla de inicio de Teconomy en computadora" width="72%">
  &nbsp;
  <img src="docs/capturas/inicio-celular.png" alt="Pantalla de inicio de Teconomy en celular" width="21%">
</p>
<p align="center"><sub>Capturas con datos de ejemplo.</sub></p>

## Qué hace

- **Tu dinero de un vistazo:** saldo total y por cuenta (efectivo, banco, billetera virtual, tarjeta).
- **Anotar en segundos:** gastos e ingresos con categoría, cuotas y fecha.
- **Importador universal:** subí el Excel, CSV, PDF, OFX o una foto del resumen de tu banco o billetera; reconoce fechas, montos y categorías, evita repetidos y se puede deshacer. El archivo se lee en tu dispositivo.
- **Pagos fijos y sueldo:** los movimientos que se repiten se proyectan solos y aparecen en "Próximos pagos".
- **Límites por categoría:** avisos tranquilos cuando te acercás al límite que pusiste.
- **Reportes:** en qué se va el dinero, mes a mes.
- **Transferencias** entre tus cuentas.
- **Cotizaciones** del dólar y otras monedas, con conversor.
- **Asistente:** respondé preguntas como "¿cuánto gasté en comida este mes?" en lenguaje común.
- **Para todos:** letra grande, alto contraste, modo oscuro, fechas exactas y "Deshacer" al borrar.
- **Instalable** en celular y computadora, y funciona aunque se corte internet por un rato.

## Tecnologías

| Parte | Herramientas |
| --- | --- |
| Interfaz | React 19, TypeScript, MUI, React Router, Recharts |
| Estado y formularios | Zustand, React Hook Form, Zod |
| Datos y cuentas | Supabase (PostgreSQL y autenticación) |
| Publicación | Cloudflare Workers, Vite, PWA |
| Pruebas | Vitest |

## Estructura

```
src/
├── core/       lógica de negocio: cálculos, asistente, sincronización
├── features/   una carpeta por sección (inicio, gastos, cuentas, reportes…)
├── shared/     componentes y utilidades comunes
└── pruebas/    pruebas automáticas
```

## Correr el proyecto

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local   # completá con los datos de tu proyecto de Supabase
npm run dev
```

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Servidor local con recarga automática |
| `npm test` | Pruebas automáticas |
| `npm run build` | Compila la app en `dist/` |

## Publicación

Cada cambio que llega a `main` se compila y se publica automáticamente con Cloudflare Workers Builds.
Las demás ramas generan una versión de vista previa.

## Seguridad

- Las claves nunca se suben al repositorio: van en `.env.local`, que está ignorado por Git.
- La app usa solo la clave pública de Supabase. Cada persona ve únicamente sus propios datos,
  porque el acceso está restringido por usuario en la base de datos.

---

<sub>Proyecto final de carrera · © 2026 Ignacio Fermani. Todos los derechos reservados.</sub>
