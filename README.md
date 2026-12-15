# Sistema Bibliotecario

Proyecto académico para modelar una biblioteca, exponer CRUD REST de personas y roles, y mantener una interfaz de gestión conectada a PostgreSQL.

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

La API queda en `http://localhost:3000`. Los CRUD están disponibles en `/persona` y `/rol` con `POST`, `GET`, `GET /:id`, `PATCH /:id` y `DELETE /:id`; requieren JWT con rol `ADMINISTRADOR`.

La identidad está bajo `/auth`: `POST /registro`, `POST /verificar`, `POST /reenviar`, `POST /login`, `GET /perfil` y `GET /admin/usuarios`. El código de verificación se recibe localmente en Mailpit (`http://localhost:8025`). El `.env` requiere `JWT_SECRET`, `OTP_PEPPER` y los datos SMTP; no publiques el `.env`.

## Iniciar el frontend

Desde una tercera terminal:

```powershell
cd frontend
pnpm.cmd install
pnpm.cmd dev
```

Abre `http://localhost:5173`. El frontend ofrece operaciones CRUD de personas y roles; para usarlas, las peticiones deben incluir un JWT de una cuenta con rol `ADMINISTRADOR`.

## Pruebas unitarias

Las pruebas unitarias de `PersonaService` y `RolService` usan repositorios simulados; no requieren iniciar Docker, PostgreSQL ni NestJS. Las pruebas de integración usan una base PostgreSQL separada en el puerto 5435.

```powershell
cd backend
npm run test:unit
npm run test:unit -- --coverage
npm run test:integration
npm run test:e2e:lab04
npm run lint
npm run build
```

Para Lab04, `powershell.exe -ExecutionPolicy Bypass -File .\lab04-kit\preparar-db.ps1` aplica la migración y prepara PostgreSQL y Mailpit; `powershell.exe -ExecutionPolicy Bypass -File .\lab04-kit\probar.ps1` ejecuta OTP, integración HTTP y build contra la base exclusiva `biblioteca_test`. El workflow de CI tiene jobs separados para Persona/Rol y para registro, JWT y autorización.

Para las pruebas de Persona y Rol, configura `DB_TEST_PASSWORD` en el `.env` local y usa el contenedor `biblioteca-postgres-test` en el puerto 5435. CI crea bases temporales para sus pruebas. El reporte HTML de cobertura incluye los servicios de Persona y Rol.

El reporte HTML de cobertura se genera en `backend/coverage/lcov-report/index.html`; `coverage/` está excluido de Git.

## Ramas

El trabajo del laboratorio continúa en `desarrollo`. No se promueve automáticamente a `pruebas` ni a `master`.
