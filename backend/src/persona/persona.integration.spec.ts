import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PersonaService } from './persona.service.js';
import { Persona } from './entities/persona.entity.js';
import { CreatePersonaDto } from './dto/create-persona.dto.js';

// Carga DB_TEST_PASSWORD del .env del repositorio en local. En Actions se inyecta como secret.
config({
  path: resolve(process.cwd(), '..', '.env'),
  override: false,
  quiet: true,
});

describe('PersonaService - Integracion PostgreSQL', () => {
  let modulo: TestingModule | undefined;
  let service: PersonaService;
  let repo: Repository<Persona>;

  const ejemplo = (): CreatePersonaDto => ({
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1712345678',
    correo: 'ana@example.com',
    telefono: '0991234567',
  });

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;
    if (!password) {
      throw new Error(
        'Falta DB_TEST_PASSWORD. Configúrala en el .env raíz o en el entorno.',
      );
    }

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_TEST_HOST ?? '127.0.0.1',
          port: Number(process.env.DB_TEST_PORT ?? 5435),
          username: process.env.DB_TEST_USER ?? 'biblioteca_test',
          password,
          database: process.env.DB_TEST_DATABASE ?? 'biblioteca_test_db',
          entities: [Persona],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();

    service = modulo.get<PersonaService>(PersonaService);
    repo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
    await modulo.init();
  }, 30000);

  beforeEach(async () => {
    await repo.clear();
  });

  afterAll(async () => {
    await modulo?.close();
  });

  it('I01: guarda una persona en PostgreSQL', async () => {
    const dto = ejemplo();

    const resultado = await service.create(dto);
    const guardado = await repo.findOneBy({ id_persona: resultado.id_persona });

    expect(resultado.id_persona).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject(dto);
    expect(await repo.count()).toBe(1);
  });

  it('I02: rechaza la identificacion duplicada', async () => {
    const dto = ejemplo();
    await service.create(dto);

    const duplicado = {
      ...dto,
      nombres: 'Maria',
      correo: 'maria@example.com',
    };

    await expect(service.create(duplicado)).rejects.toMatchObject({
      driverError: { code: '23505' },
    });
    expect(await repo.count()).toBe(1);
  });
});
