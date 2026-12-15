import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator.js';

interface AuthenticatedRequest {
  user?: { roles?: string[] };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!permitidos?.length) return true;

    const usuario = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>().user;
    if (permitidos.some((rol) => usuario?.roles?.includes(rol))) return true;
    throw new ForbiddenException('Permiso insuficiente');
  }
}
