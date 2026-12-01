# Backend Biblioteca

API NestJS con PostgreSQL y TypeORM. El servicio `PersonaService` contiene el CRUD inicial de personas.

```powershell
pnpm.cmd install
pnpm.cmd run start:dev
```

La API usa el `.env` de la raíz del repositorio y escucha en `http://localhost:3000`.

## Unit tests

La suite Jest sustituye el repositorio TypeORM con un mock y no requiere una conexión a PostgreSQL.

```powershell
pnpm.cmd test -- src/persona/persona.service.spec.ts
pnpm.cmd run test:cov -- src/persona/persona.service.spec.ts
```
