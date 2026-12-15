import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { rolApi } from './api';
import type { CreateRolInput, Rol } from './types';

type DrawerState = { kind: 'create' } | { kind: 'edit'; rol: Rol } | null;
type Filter = 'all' | 'active' | 'inactive';
type RoleDrawerProps = Readonly<{
  state: Exclude<DrawerState, null>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: CreateRolInput, estado?: boolean) => Promise<void>;
}>;

function RoleDrawer({
  state,
  saving,
  onClose,
  onSubmit,
}: RoleDrawerProps) {
  const rol = state.kind === 'edit' ? state.rol : undefined;
  const [nombre, setNombre] = useState(rol?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(rol?.descripcion ?? '');
  const [estado, setEstado] = useState(rol?.estado ?? true);
  const submitLabel = getRoleSubmitLabel(saving, Boolean(rol));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSubmit(
      { nombre: nombre.trim(), descripcion: descripcion.trim() || undefined },
      estado,
    );
  }

  return (
    <div
      className="drawer-scrim"
    >
      <dialog open className="drawer" aria-labelledby="role-drawer-title">
        <div className="drawer-topline">
          <span>{rol ? 'ACTUALIZAR PERFIL' : 'NUEVO PERFIL'}</span>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar formulario">×</button>
        </div>
        <div className="drawer-heading">
          <span className="drawer-kicker">ADMINISTRACIÓN DE ACCESOS</span>
          <h2 id="role-drawer-title">{rol ? 'Editar rol' : 'Crear rol'}</h2>
          <p>Define un nombre y una descripción para este perfil.</p>
        </div>
        <form className="person-form" onSubmit={submit}>
          <label>
            Nombre del rol <b>*</b>
            <input
              autoFocus
              required
              maxLength={50}
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              placeholder="Ej. Administrador"
            />
          </label>
          <label>
            Descripción <span className="optional-label">Opcional</span>
            <textarea
              maxLength={255}
              rows={4}
              value={descripcion}
              onChange={(event) => setDescripcion(event.target.value)}
              placeholder="Responsabilidades y alcance del rol"
            />
          </label>
          {rol && (
            <label className="role-state-control">
              <input
                type="checkbox"
                checked={estado}
                onChange={(event) => setEstado(event.target.checked)}
              />
              <span>Rol activo</span>
            </label>
          )}
          <div className="drawer-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {submitLabel}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

function getRoleSubmitLabel(saving: boolean, editing: boolean) {
  if (saving) return 'Guardando…';
  if (editing) return 'Guardar cambios';
  return 'Crear rol';
}

export default function RoleManagement() {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [notice, setNotice] = useState('');

  async function loadRoles() {
    setLoading(true);
    try {
      setRoles(await rolApi.list());
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudieron cargar los roles');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRoles();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeCount = roles.filter((rol) => rol.estado).length;
  const visibleRoles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es');
    return roles.filter((rol) => {
      const matchesFilter = filter === 'all' || rol.estado === (filter === 'active');
      const matchesSearch = !query || [rol.nombre, rol.descripcion ?? '']
        .some((field) => field.toLocaleLowerCase('es').includes(query));
      return matchesFilter && matchesSearch;
    });
  }, [filter, roles, search]);

  async function saveRol(input: CreateRolInput, estado = true) {
    setSaving(true);
    try {
      if (drawer?.kind === 'edit') {
        await rolApi.update(drawer.rol.id_rol, { ...input, estado });
        setNotice('Rol actualizado correctamente');
      } else {
        await rolApi.create(input);
        setNotice('Rol creado correctamente');
      }
      setDrawer(null);
      await loadRoles();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo guardar el rol');
    } finally {
      setSaving(false);
    }
  }

  async function deleteRol(rol: Rol) {
    if (!window.confirm(`¿Eliminar el rol «${rol.nombre}»?`)) return;
    try {
      await rolApi.remove(rol.id_rol);
      setNotice('Rol eliminado');
      await loadRoles();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo eliminar el rol');
    }
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> ACCESOS</div>
          <h1>Roles</h1>
          <p>Perfiles que organizan los permisos del equipo.</p>
        </div>
          <button type="button" className="button button-primary add-button" onClick={() => setDrawer({ kind: 'create' })}>+ Nuevo rol</button>
      </section>

      <section className="stats-grid role-stats" aria-label="Resumen de roles">
        <article className="stat-card stat-card-featured">
          <div className="stat-label">ROLES REGISTRADOS</div>
          <div className="stat-number">{loading ? '—' : roles.length.toString().padStart(2, '0')}</div>
          <div className="stat-foot">Perfiles del sistema bibliotecario</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">ACTIVOS</div>
          <div className="stat-number">{loading ? '—' : activeCount.toString().padStart(2, '0')}</div>
          <div className="stat-foot"><span className="tiny-dot active-dot" /> Disponibles para asignación</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">INACTIVOS</div>
          <div className="stat-number">{loading ? '—' : (roles.length - activeCount).toString().padStart(2, '0')}</div>
          <div className="stat-foot"><span className="tiny-dot inactive-dot" /> No disponibles</div>
        </article>
      </section>

      <section className="directory-panel">
        <div className="panel-heading">
          <div><span className="panel-kicker">CONFIGURACIÓN</span><h2>Perfiles de acceso <span className="record-count">{roles.length}</span></h2></div>
          <span className="panel-updated">{loading ? 'Cargando…' : 'Sincronizado con PostgreSQL'}</span>
        </div>
        <div className="toolbar">
          <label className="search-box"><input aria-label="Buscar roles" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre o descripción" /></label>
          <div className="filter-group" aria-label="Filtrar por estado">
            <button type="button" className={filter === 'all' ? 'filter-active' : ''} onClick={() => setFilter('all')}>Todos <span>{roles.length}</span></button>
            <button type="button" className={filter === 'active' ? 'filter-active' : ''} onClick={() => setFilter('active')}>Activos</button>
            <button type="button" className={filter === 'inactive' ? 'filter-active' : ''} onClick={() => setFilter('inactive')}>Inactivos</button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="role-table">
            <thead><tr><th>ROL</th><th>DESCRIPCIÓN</th><th>ESTADO</th><th><span className="sr-only">ACCIONES</span></th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={4}><div className="table-loading"><span className="loading-pulse" />Cargando roles…</div></td></tr> : visibleRoles.map((rol) => (
                <tr key={rol.id_rol}>
                  <td><strong className="role-name">{rol.nombre}</strong></td>
                  <td>{rol.descripcion || <span className="role-empty-description">Sin descripción</span>}</td>
                  <td><span className={`state-pill ${rol.estado ? 'state-active' : 'state-inactive'}`}><span />{rol.estado ? 'Activo' : 'Inactivo'}</span></td>
                  <td><div className="row-actions role-actions"><button type="button" className="button button-quiet role-action-button" onClick={() => setDrawer({ kind: 'edit', rol })}>Editar</button><button type="button" className="button button-quiet role-action-button role-delete-button" onClick={() => void deleteRol(rol)}>Eliminar</button></div></td>
                </tr>
              ))}
              {!loading && visibleRoles.length === 0 && <tr><td colSpan={4}><div className="empty-state"><strong>{roles.length ? 'No encontramos coincidencias' : 'Aún no hay roles'}</strong><p>{roles.length ? 'Prueba con otro nombre o descripción.' : 'Crea el primer perfil para organizar el acceso al sistema.'}</p></div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="panel-footer"><span>Mostrando <strong>{visibleRoles.length}</strong> de <strong>{roles.length}</strong> roles</span><span>Los cambios se guardan en PostgreSQL</span></div>
      </section>

      <footer className="page-footer"><span>ADMINISTRACIÓN DEL SISTEMA BIBLIOTECARIO</span><span>ROLES <b>02</b> / 04</span></footer>
      {drawer && <RoleDrawer key={drawer.kind === 'edit' ? drawer.rol.id_rol : 'new-role'} state={drawer} saving={saving} onClose={() => setDrawer(null)} onSubmit={saveRol} />}
      {notice && <output className="toast"><span className="sr-only">Estado:</span>{notice}</output>}
    </>
  );
}
