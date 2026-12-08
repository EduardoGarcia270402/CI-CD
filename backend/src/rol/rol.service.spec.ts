import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { FindManyOptions, FindOptionsWhere } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

const rolId = '550e8400-e29b-41d4-a716-446655440010';
const createDto: CreateRolDto = {
  nombre: 'Bibliotecario',
  descripcion: 'Administra el catálogo',
};
const sampleRol: Rol = {
  id_rol: rolId,
  ...createDto,
  descripcion: createDto.descripcion ?? null,
  estado: true,
};

function createRepositoryMock() {
  return {
    create: jest.fn<(dto: CreateRolDto) => Rol>(),
    save: jest.fn<(rol: Rol) => Promise<Rol>>(),
    find: jest.fn<(options: FindManyOptions<Rol>) => Promise<Rol[]>>(),
    findOneBy: jest.fn<
      (where: FindOptionsWhere<Rol>) => Promise<Rol | null>
    >(),
    delete: jest.fn<(criteria: string) => Promise<{ affected?: number }>>(),
  };
}

describe('RolService', () => {
  let service: RolService;
  let moduleRef: TestingModule;
  let repository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    repository = createRepositoryMock();
    moduleRef = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repository },
      ],
    }).compile();
    service = moduleRef.get<RolService>(RolService);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('R01: crea y guarda un rol', async () => {
    repository.create.mockReturnValue(sampleRol);
    repository.save.mockResolvedValue(sampleRol);

    const result = await service.create(createDto);

    expect(repository.create).toHaveBeenCalledWith(createDto);
    expect(repository.save).toHaveBeenCalledWith(sampleRol);
    expect(result).toBe(sampleRol);
  });

  it('R02: convierte nombre duplicado en ConflictException', async () => {
    repository.create.mockReturnValue(sampleRol);
    repository.save.mockRejectedValue(
      Object.assign(new Error('unique violation'), {
        driverError: { code: '23505' },
      }),
    );

    await expect(service.create(createDto)).rejects.toMatchObject({
      name: 'ConflictException',
      message: `Ya existe el rol ${createDto.nombre}`,
    });
  });

  it('R03: propaga errores de base de datos al crear', async () => {
    const databaseError = new Error('Error de conexión');
    repository.create.mockReturnValue(sampleRol);
    repository.save.mockRejectedValue(databaseError);

    await expect(service.create(createDto)).rejects.toBe(databaseError);
  });

  it('R03b: propaga errores con metadatos incompletos del driver', async () => {
    const databaseError = Object.assign(new Error('Error del driver'), {
      driverError: {},
    });
    repository.create.mockReturnValue(sampleRol);
    repository.save.mockRejectedValue(databaseError);

    await expect(service.create(createDto)).rejects.toBe(databaseError);
  });

  it('R03c: propaga códigos de error del driver que no son texto', async () => {
    const databaseError = Object.assign(new Error('Código inesperado'), {
      driverError: { code: 23505 },
    });
    repository.create.mockReturnValue(sampleRol);
    repository.save.mockRejectedValue(databaseError);

    await expect(service.create(createDto)).rejects.toBe(databaseError);
  });

  it('R04: devuelve los roles ordenados por nombre', async () => {
    const roles = [sampleRol];
    repository.find.mockResolvedValue(roles);

    const result = await service.findAll();

    expect(repository.find).toHaveBeenCalledWith({ order: { nombre: 'ASC' } });
    expect(result).toBe(roles);
  });

  it('R05: propaga errores de base de datos al listar', async () => {
    const databaseError = new Error('Error de consulta');
    repository.find.mockRejectedValue(databaseError);

    await expect(service.findAll()).rejects.toBe(databaseError);
  });

  it('R06: devuelve un rol existente por UUID', async () => {
    repository.findOneBy.mockResolvedValue(sampleRol);

    const result = await service.findOne(rolId);

    expect(repository.findOneBy).toHaveBeenCalledWith({ id_rol: rolId });
    expect(result).toBe(sampleRol);
  });

  it('R07: rechaza con NotFoundException un rol inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(rolId)).rejects.toMatchObject({
      name: 'NotFoundException',
      message: `No existe el rol ${rolId}`,
    });
  });

  it('R08: actualiza y guarda un rol existente', async () => {
    const updateDto: UpdateRolDto = { descripcion: 'Gestiona la biblioteca' };
    const updatedRol = { ...sampleRol, ...updateDto };
    repository.findOneBy.mockResolvedValue({ ...sampleRol });
    repository.save.mockResolvedValue(updatedRol);

    const result = await service.update(rolId, updateDto);

    expect(repository.findOneBy).toHaveBeenCalledWith({ id_rol: rolId });
    expect(repository.save).toHaveBeenCalledWith(updatedRol);
    expect(result.descripcion).toBe(updateDto.descripcion);
  });

  it('R09: no guarda si se actualiza un rol inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(rolId, { descripcion: 'Actualizado' }),
    ).rejects.toMatchObject({ name: 'NotFoundException' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('R10: convierte nombre duplicado en conflicto al actualizar', async () => {
    const updateDto: UpdateRolDto = { nombre: 'Administrador' };
    repository.findOneBy.mockResolvedValue({ ...sampleRol });
    repository.save.mockRejectedValue(
      Object.assign(new Error('unique violation'), {
        driverError: { code: '23505' },
      }),
    );

    await expect(service.update(rolId, updateDto)).rejects.toMatchObject({
      name: 'ConflictException',
      message: `Ya existe el rol ${updateDto.nombre}`,
    });
  });

  it('R10b: usa el nombre actual si el conflicto es al cambiar otro campo', async () => {
    repository.findOneBy.mockResolvedValue({ ...sampleRol });
    repository.save.mockRejectedValue(
      Object.assign(new Error('unique violation'), {
        driverError: { code: '23505' },
      }),
    );

    await expect(
      service.update(rolId, { descripcion: 'Descripción duplicada' }),
    ).rejects.toMatchObject({
      name: 'ConflictException',
      message: `Ya existe el rol ${sampleRol.nombre}`,
    });
  });

  it('R10c: propaga otros errores de base de datos al actualizar', async () => {
    const databaseError = new Error('Error al actualizar');
    repository.findOneBy.mockResolvedValue({ ...sampleRol });
    repository.save.mockRejectedValue(databaseError);

    await expect(
      service.update(rolId, { descripcion: 'Cambio' }),
    ).rejects.toBe(databaseError);
  });

  it('R11: elimina un rol cuando el repositorio confirma el borrado', async () => {
    repository.delete.mockResolvedValue({ affected: 1 });

    const result = await service.remove(rolId);

    expect(repository.delete).toHaveBeenCalledWith(rolId);
    expect(result).toBeUndefined();
  });

  it('R12: rechaza si el rol no existe al eliminar', async () => {
    repository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove(rolId)).rejects.toMatchObject({
      name: 'NotFoundException',
      message: `No existe el rol ${rolId}`,
    });
  });

  it('R13: impide eliminar un rol asignado a usuarios', async () => {
    repository.delete.mockRejectedValue(
      Object.assign(new Error('foreign key violation'), {
        driverError: { code: '23503' },
      }),
    );

    await expect(service.remove(rolId)).rejects.toMatchObject({
      name: 'ConflictException',
      message: 'No se puede eliminar el rol porque está asignado a usuarios',
    });
  });
});
