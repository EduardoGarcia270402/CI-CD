import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

config({
  path: resolve(process.cwd(), '..', '.env'),
  override: false,
  quiet: true,
});

describe('RolService - Integración PostgreSQL', () => {
  let moduleRef: TestingModule | undefined;
  let service: RolService;
  let repository: Repository<Rol>;

  const example = (nombre = 'Rol de integración'): CreateRolDto => ({
    nombre,
    descripcion: 'Rol creado por pruebas de integración',
  });

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;
    if (!password) {
      throw new Error(
        'Falta DB_TEST_PASSWORD. Configúrala en el .env raíz o en el entorno.',
      );
    }

    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_TEST_HOST ?? '127.0.0.1',
          port: Number(process.env.DB_TEST_PORT ?? 5435),
          username: process.env.DB_TEST_USER ?? 'biblioteca_test',
          password,
          database: process.env.DB_TEST_DATABASE ?? 'biblioteca_test_db',
          entities: [Rol],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Rol]),
      ],
      providers: [RolService],
    }).compile();

    service = moduleRef.get<RolService>(RolService);
    repository = moduleRef.get<Repository<Rol>>(getRepositoryToken(Rol));
    await moduleRef.init();
  }, 30000);

  beforeEach(async () => {
    await repository.clear();
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('RI01: crea un rol y lo recupera desde PostgreSQL', async () => {
    const result = await service.create(example());
    const stored = await repository.findOneBy({ id_rol: result.id_rol });

    expect(result.id_rol).toBeDefined();
    expect(stored).toMatchObject(example());
    expect(await repository.count()).toBe(1);
  });

  it('RI02: lista los roles ordenados por nombre', async () => {
    await service.create(example('Zoología'));
    await service.create(example('Administración'));

    const result = await service.findAll();

    expect(result.map((rol) => rol.nombre)).toEqual([
      'Administración',
      'Zoología',
    ]);
  });

  it('RI03: consulta y actualiza un rol existente', async () => {
    const created = await service.create(example());
    const found = await service.findOne(created.id_rol);
    const updated = await service.update(created.id_rol, {
      nombre: 'Rol actualizado',
      estado: false,
    });

    expect(found.nombre).toBe('Rol de integración');
    expect(updated).toMatchObject({ nombre: 'Rol actualizado', estado: false });
    expect(await repository.findOneBy({ id_rol: created.id_rol })).toMatchObject(
      { nombre: 'Rol actualizado', estado: false },
    );
  });

  it('RI04: rechaza nombres duplicados', async () => {
    await service.create(example());

    await expect(service.create(example())).rejects.toMatchObject({
      name: 'ConflictException',
    });
    expect(await repository.count()).toBe(1);
  });

  it('RI05: elimina el rol de PostgreSQL', async () => {
    const created = await service.create(example());

    await service.remove(created.id_rol);

    expect(await repository.findOneBy({ id_rol: created.id_rol })).toBeNull();
    expect(await repository.count()).toBe(0);
  });
});
