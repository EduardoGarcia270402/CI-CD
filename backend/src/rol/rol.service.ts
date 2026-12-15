import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';

function postgresErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('driverError' in error)) {
    return undefined;
  }
  const driverError = error.driverError;
  if (typeof driverError !== 'object' || driverError === null || !('code' in driverError)) {
    return undefined;
  }
  return typeof driverError.code === 'string' ? driverError.code : undefined;
}

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly roles: Repository<Rol>,
  ) {}

  async create(dto: CreateRolDto): Promise<Rol> {
    try {
      return await this.roles.save(this.roles.create(dto));
    } catch (error) {
      if (postgresErrorCode(error) === '23505') {
        throw new ConflictException(`Ya existe el rol ${dto.nombre}`);
      }
      throw error;
    }
  }

  findAll(): Promise<Rol[]> {
    return this.roles.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.roles.findOneBy({ id_rol: id });
    if (!rol) {
      throw new NotFoundException(`No existe el rol ${id}`);
    }
    return rol;
  }

  async update(id: string, dto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, dto);
    try {
      return await this.roles.save(rol);
    } catch (error) {
      if (postgresErrorCode(error) === '23505') {
        throw new ConflictException(`Ya existe el rol ${dto.nombre ?? rol.nombre}`);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const result = await this.roles.delete(id);
      if (!result.affected) {
        throw new NotFoundException(`No existe el rol ${id}`);
      }
    } catch (error) {
      if (postgresErrorCode(error) === '23503') {
        throw new ConflictException(
          'No se puede eliminar el rol porque está asignado a usuarios',
        );
      }
      throw error;
    }
  }
}
