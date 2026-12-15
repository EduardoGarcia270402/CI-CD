# Backend Biblioteca

API NestJS con PostgreSQL y TypeORM. Incluye CRUD de personas y de roles.

En un checkout limpio, instala desde el lockfile de npm y arranca NestJS:

```powershell
npm ci
npm run start:dev
```

La API usa el `.env` de la raíz del repositorio y escucha en `http://localhost:3000`. Los endpoints CRUD están bajo `/persona` y `/rol`; requieren un token JWT de `ADMINISTRADOR`. El flujo de identidad está bajo `/auth` e incluye registro, verificación OTP, reenvío, login y perfil.

## Verificación local

Las pruebas unitarias sustituyen el repositorio TypeORM con un mock y no requieren PostgreSQL. Las pruebas de integración usan un contenedor y una base de datos exclusivos en `127.0.0.1:5435`.

```powershell
npm run lint
npm run test:unit
npm run test:unit -- --coverage
npm run build
npm run test:integration
npm run test:e2e:lab04
```

Para integración, agrega `DB_TEST_PASSWORD` al `.env` de la raíz. La prueba lo carga desde `../.env`; la base que usa es `biblioteca_test_db`, en el puerto `5435`, separada de la base local de desarrollo. No uses la base de desarrollo para estas pruebas.

El workflow se encuentra en `.github/workflows/ci.yml` y levanta una base PostgreSQL desechable para las suites de integración de Persona y Rol.

Para la integración HTTP del Laboratorio 04, usa los scripts que vienen en el kit extraído en la raíz:

```powershell
powershell.exe -ExecutionPolicy Bypass -File ..\lab04-kit\preparar-db.ps1
powershell.exe -ExecutionPolicy Bypass -File ..\lab04-kit\probar.ps1
```

Mailpit muestra el código de verificación en `http://localhost:8025`. Configura `JWT_SECRET`, `OTP_PEPPER`, `SMTP_HOST` y `SMTP_PORT` en el `.env` raíz. El pipeline incluye el job `integrar-auth` con PostgreSQL temporal.
