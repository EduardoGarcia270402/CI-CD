import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource } from 'typeorm';

interface JwtPayload {
  sub: string;
  username: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectDataSource() private readonly db: DataSource,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub || !payload.username) {
      throw new UnauthorizedException('Token inválido');
    }

    const usuarios: Array<{
      id_usuario: string;
      username: string;
      roles: string[] | null;
    }> = await this.db.query(
      `SELECT u.id_usuario, u.username,
              COALESCE(array_agg(r.nombre) FILTER (WHERE r.nombre IS NOT NULL), '{}') AS roles
       FROM usuario u
       LEFT JOIN usuario_rol ur ON ur.id_usuario = u.id_usuario AND ur.estado = TRUE
       LEFT JOIN rol r ON r.id_rol = ur.id_rol AND r.estado = TRUE
       WHERE u.id_usuario = $1 AND u.username = $2
         AND u.estado = TRUE AND u.correo_verificado = TRUE
       GROUP BY u.id_usuario, u.username`,
      [payload.sub, payload.username],
    );
    const usuario = usuarios[0];
    if (!usuario) {
      throw new UnauthorizedException('La cuenta está inactiva o no verificada');
    }
    return {
      id_usuario: usuario.id_usuario,
      username: usuario.username,
      roles: usuario.roles ?? [],
    };
  }
}
