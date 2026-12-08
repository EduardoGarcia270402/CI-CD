import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';
import type { FindManyOptions, FindOptionsWhere } from 'typeorm';

const personaId = '550e8400-e29b-41d4-a716-446655440000';

const createDto: CreatePersonaDto = {
  nombres: 'Ana',
  apellidos: 'Pérez',
  identificacion: 'CI-001',
  correo: 'ana@example.com',
  telefono: '0991234567',
};

const samplePersona: Persona = {
  id_persona: personaId,
  ...createDto,
  telefono: createDto.telefono ?? null,
  estado: true,
  fecha_creacion: new Date('2026-11-30T10:00:00.000Z'),
};

function createRepositoryMock() {
  return {
    create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
    
    save: jest.fn<(persona: Persona) => Promise<Persona>>(),
    find: jest.fn<(options: FindManyOptions<Persona>) => Promise<Persona[]>>(),
    findOneBy: jest.fn<
      (where: FindOptionsWhere<Persona>) => Promise<Persona | null>
    >(),
    delete: jest.fn<(criteria: string) => Promise<{ affected?: number }>>(),
  };
}

describe('PersonaService', () => {
  let service: PersonaService;
  let moduleRef: TestingModule;
  let repository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    repository = createRepositoryMock();
    moduleRef = await Test.createTestingModule({
      providers: [
        PersonaService,
        {
          provide: getRepositoryToken(Persona),
          useValue: repository,
        },
      ],
    }).compile();
    service = moduleRef.get<PersonaService>(PersonaService);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('C01: crea y guarda una persona', async () => {
    // Arrange
    repository.create.mockReturnValue(samplePersona);
    repository.save.mockResolvedValue(samplePersona);

    // Act
    const result = await service.create(createDto);

    // Assert
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith(createDto);
    expect(repository.save).toHaveBeenCalledWith(samplePersona);
    expect(result).toBe(samplePersona);
  });

  it('C02: propaga el error si falla el guardado', async () => {
    // Arrange
    const databaseError = new Error('No fue posible guardar la persona');
    repository.create.mockReturnValue(samplePersona);
    repository.save.mockRejectedValue(databaseError);

    // Act + Assert
    await expect(service.create(createDto)).rejects.toBe(databaseError);
    expect(repository.save).toHaveBeenCalledWith(samplePersona);
  });

  it('C03: devuelve la lista de personas ordenada', async () => {
    // Arrange
    const people = [samplePersona];
    repository.find.mockResolvedValue(people);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repository.find).toHaveBeenCalledWith({
      order: { apellidos: 'ASC', nombres: 'ASC' },
    });
    expect(result).toBe(people);
  });

  it('C04: propaga el error si falla la consulta de la lista', async () => {
    // Arrange
    const databaseError = new Error('No fue posible consultar personas');
    repository.find.mockRejectedValue(databaseError);

    // Act + Assert
    await expect(service.findAll()).rejects.toBe(databaseError);
    expect(repository.find).toHaveBeenCalledTimes(1);
  });

  it('C05: devuelve una persona existente por UUID', async () => {
    // Arrange
    repository.findOneBy.mockResolvedValue(samplePersona);

    // Act
    const result = await service.findOne(personaId);

    // Assert
    expect(repository.findOneBy).toHaveBeenCalledWith({
      id_persona: personaId,
    });
    expect(result).toBe(samplePersona);
  });

  it('C06: rechaza con NotFoundException un UUID inexistente', async () => {
    // Arrange
    repository.findOneBy.mockResolvedValue(null);

    // Act + Assert
    await expect(service.findOne(personaId)).rejects.toMatchObject({
      name: 'NotFoundException',
      message: `No existe la persona ${personaId}`,
    });
    expect(repository.findOneBy).toHaveBeenCalledWith({
      id_persona: personaId,
    });
  });

  it('C07: actualiza y guarda una persona existente', async () => {
    // Arrange
    const updateDto: UpdatePersonaDto = { telefono: '0987654321' };
    const updatedPersona = { ...samplePersona, ...updateDto };
    repository.findOneBy.mockResolvedValue({ ...samplePersona });
    repository.save.mockResolvedValue(updatedPersona);

    // Act
    const result = await service.update(personaId, updateDto);

    // Assert
    expect(repository.findOneBy).toHaveBeenCalledWith({
      id_persona: personaId,
    });
    expect(repository.save).toHaveBeenCalledWith(updatedPersona);
    expect(result.telefono).toBe('0987654321');
  });

  it('C08: no guarda si se intenta actualizar una persona inexistente', async () => {
    // Arrange
    repository.findOneBy.mockResolvedValue(null);

    // Act + Assert
    await expect(
      service.update(personaId, { telefono: '0987654321' }),
    ).rejects.toMatchObject({ name: 'NotFoundException' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona cuando el repositorio confirma el borrado', async () => {
    // Arrange
    repository.delete.mockResolvedValue({ affected: 1 });

    // Act
    const result = await service.remove(personaId);

    // Assert
    expect(repository.delete).toHaveBeenCalledWith(personaId);
    expect(result).toBeUndefined();
  });

  it('C10: rechaza si el repositorio no eliminó ninguna persona', async () => {
    // Arrange
    repository.delete.mockResolvedValue({ affected: 0 });

    // Act + Assert
    await expect(service.remove(personaId)).rejects.toMatchObject({
      name: 'NotFoundException',
      message: `No existe la persona ${personaId}`,
    });
    expect(repository.delete).toHaveBeenCalledWith(personaId);
  });
});