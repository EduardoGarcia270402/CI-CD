# Sistema Bibliotecario

Proyecto académico para modelar una biblioteca, exponer un CRUD REST de personas y mantener una interfaz de gestión conectada a PostgreSQL.

## Requisitos

- Node.js 24 para el backend y pnpm para el frontend.
- Docker Desktop con el motor Linux iniciado.

## Iniciar PostgreSQL

Desde la raíz del repositorio:

```powershell
docker compose up -d
docker compose ps
docker compose exec -T postgres pg_isready -U biblioteca -d biblioteca_db
```

El esquema está en `database/01_schema.sql`. Si la base está vacía, puedes aplicarlo con:

```powershell
Get-Content .\database\01_schema.sql | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U biblioteca -d biblioteca_db
```

No ejecutes ese comando si las tablas ya existen.

## Iniciar el backend

Desde otra terminal:

```powershell
cd backend
npm ci
npm run start:dev
```

La API queda en `http://localhost:3000`. Las rutas disponibles son `POST`, `GET`, `PATCH` y `DELETE` en `/persona`.

## Iniciar el frontend

Desde una tercera terminal:

```powershell
cd frontend
pnpm.cmd install
pnpm.cmd dev
```

Abre `http://localhost:5173`. El frontend consume la API de `http://localhost:3000` y ofrece búsqueda, filtros y operaciones CRUD de personas.

## Pruebas unitarias

Las pruebas unitarias de `PersonaService` usan un repositorio simulado; no requieren iniciar Docker, PostgreSQL ni NestJS. Las pruebas de integración usan una base PostgreSQL de pruebas separada en el puerto 5435.

```powershell
cd backend
npm run test:unit
npm run test:unit -- --coverage --collectCoverageFrom=src/persona/persona.service.ts
npm run test:integration
npm run lint
npm run build
```

Para las pruebas de integración, configura `DB_TEST_PASSWORD` en el `.env` local y crea/inicia el contenedor `biblioteca-postgres-test` de la base exclusiva `biblioteca_test_db`. En GitHub, configura el mismo valor como secreto Actions `DB_TEST_PASSWORD`. El pipeline CI corre lint, pruebas unitarias, build, publica `backend/coverage/` como artefacto y luego ejecuta las pruebas de integración con PostgreSQL.

El reporte HTML de cobertura se genera en `backend/coverage/lcov-report/index.html`; `coverage/` está excluido de Git.

## Ramas

El trabajo del laboratorio continúa en `desarrollo`. No se promueve automáticamente a `pruebas` ni a `master`.
