<div align="center">

<img src="public/favicon.svg" alt="" width="72" height="72">

# Teconomy

**Your personal finances, clear and stress-free.**

A web app to record expenses and income, see how much money you have and plan your month,
designed so anyone can understand it from the first use.

[Open the app](https://teconomy.gestion-gastos.workers.dev)

[Español](README.md) · **English**

![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-1c1c1c?logo=supabase&logoColor=3ecf8e)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-f38020?logo=cloudflare&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa&logoColor=white)

</div>

<p align="center">
  <img src="docs/capturas/inicio.png" alt="Teconomy home screen on a computer" width="72%">
  &nbsp;
  <img src="docs/capturas/inicio-celular.png" alt="Teconomy home screen on a phone" width="21%">
</p>
<p align="center"><sub>Screenshots with sample data. The app itself is in Spanish (Argentina).</sub></p>

## What it does

- **Your money at a glance:** total and per-account balance (cash, bank, digital wallet, credit card).
- **Record in seconds:** expenses and income with category, installments and date.
- **Universal importer** (Pro): upload the Excel, CSV, PDF, OFX file or a photo of your bank, wallet or card statement and every transaction is loaded at once.
- **Recurring payments and salary:** repeating transactions are projected automatically and shown in "Upcoming payments".
- **Category limits:** calm notices when you get close to the limit you set.
- **Reports:** where your money goes this month; with Pro, a comparison against inflation, the last 6 months, balance over time and small expenses that add up.
- **Transfers** between your accounts.
- **Exchange rates** for the US dollar and other currencies (the converter is Pro).
- **Assistant:** answers questions like "how much did I spend on food this month?" in everyday language.
- **For everyone:** large text, high contrast, dark mode, exact dates and "Undo" when deleting.
- **Installable** on phones and computers, and keeps working if the internet drops for a while.

## Importing transactions

<p align="center">
  <img src="docs/capturas/importar.png" alt="Teconomy importer showing the transactions read from a PDF statement" width="80%">
</p>

Instead of typing everything by hand, you upload the file your bank gives you and Teconomy:

- **Reads almost any format:** Excel, CSV, OFX, the statement PDF (password-protected ones too) or a photo.
- **Detects the columns by itself:** date, details, amount, debit/credit and balance, even though every bank names them differently.
- **Understands credit card statements:** purchases are expenses, the statement payment isn't counted twice, installments are labelled ("cuota 3 de 12") and US dollar charges are kept apart.
- **Suggests a category** for each transaction and learns from what you already recorded.
- **Avoids duplicates** and shows everything before saving; if something looks wrong, one tap undoes it.
- **Is private:** the file is read on your device and never uploaded anywhere.

Tested with the layout of statements from Mercado Pago, Ualá, Naranja X, Galicia, Santander, BBVA, Nación, Provincia, Macro, ICBC and Credicoop, and with Visa, Mastercard and American Express card statements. For any other file there's a screen to say what each column is.

## Plans

<p align="center">
  <img src="docs/capturas/planes.png" alt="Free and Pro plans page" width="80%">
</p>

| Free: to record and organize your money | Pro: to understand it and load everything faster |
| --- | --- |
| Home, accounts, transfers, expenses and income | Everything in Free |
| Recurring payments and category limits | Universal importer |
| Monthly summary and spending by category | Your spending compared with inflation |
| Exchange rates, Assistant and data export | Last 6 months, balance over time and small expenses |
| Hide amounts and accessibility | Currency converter |

> The plans are a **demo**: nothing is charged and you can switch between them at any time without losing data.

## Tech stack

| Area | Tools |
| --- | --- |
| Interface | React 19, TypeScript, MUI, React Router, Recharts |
| State and forms | Zustand, React Hook Form, Zod |
| Data and accounts | Supabase (PostgreSQL and authentication) |
| Hosting | Cloudflare Workers, Vite, PWA |
| Tests | Vitest |

## Structure

```
src/
├── core/       business logic: calculations, assistant, sync, importer
├── features/   one folder per section (home, expenses, accounts, reports…)
├── shared/     shared components and utilities
└── pruebas/    automated tests
```

## Running the project

Requirements: Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project details
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local server with live reload |
| `npm test` | Automated tests |
| `npm run build` | Builds the app into `dist/` |

## Deployment

Every change merged into `main` is built and published automatically with Cloudflare Workers Builds.
Other branches get a preview version.

## Security

- Keys are never committed: they live in `.env.local`, which Git ignores.
- The app only uses Supabase's public key. Each person can only see their own data,
  because access is restricted per user in the database.

---

<sub>Final degree project · © 2026 Ignacio Fermani. All rights reserved.</sub>
