param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[a-zA-Z0-9._-]{4,30}$')]
  [string]$Username
)

$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
  $running = docker compose ps --status running --services
  if ($LASTEXITCODE -ne 0 -or $running -notcontains 'postgres') {
    throw 'PostgreSQL no está activo. Inicie el contenedor con: docker compose start postgres'
  }

  $usuarioExiste = docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -tAc "SELECT COUNT(*) FROM usuario WHERE username='$Username';"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo consultar biblioteca_db.' }
  if ($usuarioExiste.Trim() -ne '1') { throw "No existe exactamente un usuario llamado $Username en biblioteca_db." }

  $rolExiste = docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -tAc "SELECT COUNT(*) FROM rol WHERE nombre='ADMINISTRADOR' AND estado=TRUE;"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo consultar el rol ADMINISTRADOR.' }
  if ($rolExiste.Trim() -ne '1') { throw 'No existe el rol ADMINISTRADOR activo. Aplique database/02_auth.sql a biblioteca_db.' }

  $sql = "INSERT INTO usuario_rol (id_usuario, id_rol, estado) SELECT u.id_usuario, r.id_rol, TRUE FROM usuario u CROSS JOIN rol r WHERE u.username='$Username' AND r.nombre='ADMINISTRADOR' ON CONFLICT (id_usuario, id_rol) DO UPDATE SET estado=TRUE;"
  docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 -c $sql
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo asignar ADMINISTRADOR.' }

  docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -c "SELECT u.username, r.nombre FROM usuario u JOIN usuario_rol ur ON ur.id_usuario=u.id_usuario JOIN rol r ON r.id_rol=ur.id_rol WHERE u.username='$Username' ORDER BY r.nombre;"
  if ($LASTEXITCODE -ne 0) { throw 'Se asignó el rol, pero no se pudo verificar la consulta final.' }
} finally {
  Pop-Location
}
