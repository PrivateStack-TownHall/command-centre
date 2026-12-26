## Isi repository

| Folder            | Isi                                                                     |
| ----------------- | ----------------------------------------------------------------------- |
| `command-centre/` | Aplikasi dashboard (React, TypeScript, Vite)                            |
| `bff/`            | Backend for Frontend: agregasi 12 backend dengan snapshot di PostgreSQL |

## Menjalankan

Butuh dua terminal:

```bash
# 1. BFF
cd bff && npm install && npm run db:create && npm run db:migrate && npm run start:dev

# 2. Front-end
cd command-centre && npm install && npm run dev
```
