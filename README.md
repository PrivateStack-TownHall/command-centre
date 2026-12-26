# Command Centre

Dashboard terpusat & Backend for Frontend (BFF) untuk memonitor dan mengelola 12 aplikasi dalam ekosistem **Bootcamp Study Case** (`commerce-core`, `operations-core`, dan template).

## Isi Repository

| Folder            | Isi                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| `command-centre/` | Aplikasi dashboard Frontend (React 19, TypeScript, Vite, TanStack Query & Table)                        |
| `bff/`            | Backend for Frontend (NestJS + Prisma + PostgreSQL): snapshot aggregator + SWR upstream cache proxy     |

## Fitur Utama BFF & Frontend

- **Snapshot Aggregator**: `/dashboard` & `/monitoring` membaca dari snapshot PostgreSQL (*stale-while-revalidate*) dalam milidetik.
- **SWR Upstream Cache (`GET /upstream/:appId/*`)**: mempercepat akses halaman Orders, Reviews, dan tab per aplikasi tanpa menunggu cold start Render.
- **Database Fallback Otomatis**: BFF menggunakan Neon sebagai database utama (`DATABASE_URL`) dan otomatis fallback ke PostgreSQL lokal `localhost:1000` (`LOCAL_DATABASE_URL`) bila Neon tidak dapat dijangkau.

## Menjalankan

Butuh dua terminal:

```bash
# 1. BFF (http://localhost:3000, Swagger di /docs)
cd bff && npm install && npm run db:create && npm run db:migrate && npm run start:dev

# 2. Front-end (http://localhost:5000)
cd command-centre && npm install && npm run dev
```

Lihat dokumentasi lengkap masing-masing proyek di [`bff/README.md`](./bff/README.md) dan [`command-centre/README.md`](./command-centre/README.md).
