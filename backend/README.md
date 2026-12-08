# Backend Biblioteca

API NestJS con PostgreSQL y TypeORM. Incluye CRUD de personas y de roles.

En un checkout limpio, instala desde el lockfile de npm y arranca NestJS:

```powershell
npm ci
npm run start:dev
```

La API usa el `.env` de la raíz del repositorio y escucha en `http://localhost:3000`. Los endpoints CRUD están bajo `/persona` y `/rol`.

## Verificación local

Las pruebas unitarias sustituyen el repositorio TypeORM con un mock y no requieren PostgreSQL. Las pruebas de integración usan un contenedor y una base de datos exclusivos en `127.0.0.1:5435`.

```powershell
npm run lint
npm run test:unit
npm run test:unit -- --coverage
npm run build
npm run test:integration
```

Para integración, agrega `DB_TEST_PASSWORD` al `.env` de la raíz. La prueba lo carga desde `../.env`; la base que usa es `biblioteca_test_db`, en el puerto `5435`, separada de la base local de desarrollo. No uses la base de desarrollo para estas pruebas.

El workflow se encuentra en `.github/workflows/ci.yml` y levanta una base PostgreSQL desechable para las suites de integración de Persona y Rol.
