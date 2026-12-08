# Backend Biblioteca

API NestJS con PostgreSQL y TypeORM. El servicio `PersonaService` contiene el CRUD inicial de personas.

En un checkout limpio, instala desde el lockfile de npm y arranca NestJS:

```powershell
npm ci
npm run start:dev
```

La API usa el `.env` de la raíz del repositorio y escucha en `http://localhost:3000`.

## Verificación local

Las pruebas unitarias sustituyen el repositorio TypeORM con un mock y no requieren PostgreSQL. Las pruebas de integración usan un contenedor y una base de datos exclusivos en `127.0.0.1:5435`.

```powershell
npm run lint
npm run test:unit
npm run test:unit -- --coverage --collectCoverageFrom=src/persona/persona.service.ts
npm run build
npm run test:integration
```

Para integración, agrega `DB_TEST_PASSWORD` al `.env` de la raíz. La prueba lo carga desde `../.env`; la base que usa es `biblioteca_test_db`, en el puerto `5435`, separada de la base local de desarrollo. No uses la base de desarrollo para estas pruebas.

En GitHub Actions, crea el secreto de repositorio `DB_TEST_PASSWORD` con el mismo valor. El workflow se encuentra en `.github/workflows/ci.yml`.
