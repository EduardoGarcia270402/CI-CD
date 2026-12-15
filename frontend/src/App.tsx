import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { personaApi } from './api';
import RoleManagement from './RoleManagement';
import type { CreatePersonaInput, Persona } from './types';

type IconName =
  | 'overview'
  | 'people'
  | 'roles'
  | 'catalog'
  | 'loans'
  | 'search'
  | 'plus'
  | 'edit'
  | 'trash'
  | 'close'
  | 'arrow'
  | 'retry'
  | 'check';

const iconPaths: Record<IconName, ReactNode> = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></>,
  people: <><path d="M16 20v-1.5a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4V20" /><circle cx="10" cy="7" r="3.5" /><path d="M20 20v-1.5a4 4 0 0 0-3-3.87M16.5 3.7a3.5 3.5 0 0 1 0 6.6" /></>,
  roles: <><path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z" /><path d="m9 12 2 2 4-4" /></>,
  catalog: <><path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v13a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5.5a1 1 0 0 1 1-1Z" /><path d="M8 4.5v15M11.5 8h5M11.5 12h5" /></>,
  loans: <><path d="M4 7.5h12a3 3 0 0 1 3 3V19" /><path d="m15.5 4 4 3.5-4 3.5M20 16H8a3 3 0 0 1-3-3V5" /><path d="m8.5 20-4-3.5 4-3.5" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  edit: <><path d="m14.5 5.5 4 4M4 20l4.5-.9L19.2 8.4a2.1 2.1 0 0 0-3-3L5.5 16.1 4 20Z" /></>,
  trash: <><path d="M4.5 7h15M9 7V4.5h6V7M7 7l.8 13h8.4L17 7M10 10.5v6M14 10.5v6" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  retry: <><path d="M20 11a8 8 0 0 0-14.8-3L4 10" /><path d="M4 5v5h5M4 13a8 8 0 0 0 14.8 3L20 14" /><path d="M20 19v-5h-5" /></>,
  check: <><path d="m5 12 4.5 4.5L19 7" /></>,
};

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

type DrawerState = { kind: 'create' } | { kind: 'edit'; persona: Persona } | null;
type Filter = 'all' | 'active' | 'inactive';
type ConnectionState = 'loading' | 'online' | 'offline';

function initials(persona: Persona) {
  return `${persona.nombres.trim().charAt(0)}${persona.apellidos.trim().charAt(0)}`.toUpperCase();
}

function PersonDrawer({
  state,
  saving,
  onClose,
  onSubmit,
}: {
  state: Exclude<DrawerState, null>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: CreatePersonaInput) => Promise<void>;
}) {
  const persona = state.kind === 'edit' ? state.persona : undefined;
  const [form, setForm] = useState<CreatePersonaInput>({
    nombres: persona?.nombres ?? '',
    apellidos: persona?.apellidos ?? '',
    identificacion: persona?.identificacion ?? '',
    correo: persona?.correo ?? '',
    telefono: persona?.telefono ?? '',
  });

  function update<K extends keyof CreatePersonaInput>(key: K, value: CreatePersonaInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSubmit({
      nombres: form.nombres.trim(),
      apellidos: form.apellidos.trim(),
      identificacion: form.identificacion.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono?.trim() || undefined,
    });
  }

  return (
    <div className="drawer-scrim" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-topline"><span>{persona ? 'ACTUALIZAR FICHA' : 'NUEVO REGISTRO'}</span><button className="icon-button" onClick={onClose} aria-label="Cerrar formulario"><Icon name="close" /></button></div>
        <div className="drawer-heading">
          <span className="drawer-kicker">DIRECTORIO DE PERSONAS</span>
          <h2 id="drawer-title">{persona ? 'Editar persona' : 'Agregar persona'}</h2>
          <p>Los campos marcados con <b>*</b> son obligatorios.</p>
        </div>
        <form className="person-form" onSubmit={submit}>
          <div className="form-row">
            <label>Nombre(s) <b>*</b><input autoFocus required maxLength={100} value={form.nombres} onChange={(event) => update('nombres', event.target.value)} placeholder="Ej. Ana María" /></label>
            <label>Apellido(s) <b>*</b><input required maxLength={100} value={form.apellidos} onChange={(event) => update('apellidos', event.target.value)} placeholder="Ej. Pérez" /></label>
          </div>
          <label>Identificación <b>*</b><input required maxLength={20} value={form.identificacion} onChange={(event) => update('identificacion', event.target.value)} placeholder="Cédula o pasaporte" /></label>
          <label>Correo electrónico <b>*</b><input required type="email" maxLength={150} value={form.correo} onChange={(event) => update('correo', event.target.value)} placeholder="nombre@correo.com" /></label>
          <label>Teléfono <span className="optional-label">Opcional</span><input maxLength={20} value={form.telefono ?? ''} onChange={(event) => update('telefono', event.target.value)} placeholder="099 123 4567" /></label>
          <div className="drawer-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={saving}>{saving ? 'Guardando…' : persona ? 'Guardar cambios' : 'Crear persona'}<Icon name="arrow" size={16} /></button></div>
        </form>
      </section>
    </div>
  );
}

type PersonWorkspaceProps = {
  people: Persona[];
  visiblePeople: Persona[];
  connection: ConnectionState;
  loading: boolean;
  activeCount: number;
  inactiveCount: number;
  search: string;
  filter: Filter;
  onSearch: (value: string) => void;
  onFilter: (value: Filter) => void;
  onCreate: () => void;
  onRetry: () => void;
  onEdit: (persona: Persona) => void;
  onDelete: (persona: Persona) => void;
};

function PersonWorkspace({
  people,
  visiblePeople,
  connection,
  loading,
  activeCount,
  inactiveCount,
  search,
  filter,
  onSearch,
  onFilter,
  onCreate,
  onRetry,
  onEdit,
  onDelete,
}: PersonWorkspaceProps) {
  return (
    <>
      <section className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> DIRECTORIO</div><h1>Personas</h1><p>Lectores y equipo de la biblioteca, en un solo lugar.</p></div>
        <button className="button button-primary add-button" onClick={onCreate}><Icon name="plus" size={17} />Nueva persona</button>
      </section>

      {connection === 'offline' && <div className="connection-banner"><span className="banner-mark">!</span><div><strong>No se puede conectar con la API</strong><p>Inicia el backend en <code>localhost:3000</code> y vuelve a intentar.</p></div><button className="button button-quiet" onClick={onRetry}><Icon name="retry" size={16} /> Reintentar</button></div>}

      <section className="stats-grid" aria-label="Resumen de personas">
        <article className="stat-card stat-card-featured"><div className="stat-label">PERSONAS REGISTRADAS <span className="stat-icon"><Icon name="people" size={17} /></span></div><div className="stat-number">{formatCount(people.length, loading)}</div><div className="stat-foot">En el directorio de la biblioteca</div><span className="stat-ornament">01</span></article>
        <article className="stat-card"><div className="stat-label">ACTIVAS <span className="stat-icon stat-icon-green"><Icon name="check" size={16} /></span></div><div className="stat-number">{formatCount(activeCount, loading)}</div><div className="stat-foot"><span className="tiny-dot active-dot" /> Con acceso vigente</div></article>
        <article className="stat-card"><div className="stat-label">INACTIVAS <span className="stat-icon stat-icon-muted"><Icon name="people" size={16} /></span></div><div className="stat-number">{formatCount(inactiveCount, loading)}</div><div className="stat-foot"><span className="tiny-dot inactive-dot" /> Sin acceso vigente</div></article>
      </section>

      <section className="directory-panel">
        <div className="panel-heading"><div><span className="panel-kicker">REGISTROS</span><h2>Directorio de personas <span className="record-count">{people.length}</span></h2></div><span className="panel-updated"><span className={`status-dot status-${connection}`} />{connection === 'online' ? 'Sincronizado con PostgreSQL' : 'Esperando conexión'}</span></div>
        <div className="toolbar"><label className="search-box"><Icon name="search" size={18} /><input aria-label="Buscar personas" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Buscar por nombre, identificación o correo" /><kbd>⌘ K</kbd></label><div className="filter-group" aria-label="Filtrar por estado"><button className={filter === 'all' ? 'filter-active' : ''} onClick={() => onFilter('all')}>Todas <span>{people.length}</span></button><button className={filter === 'active' ? 'filter-active' : ''} onClick={() => onFilter('active')}>Activas</button><button className={filter === 'inactive' ? 'filter-active' : ''} onClick={() => onFilter('inactive')}>Inactivas</button></div></div>
        <div className="table-scroll"><table><thead><tr><th>PERSONA</th><th>IDENTIFICACIÓN</th><th>CONTACTO</th><th>ESTADO</th><th><span className="sr-only">ACCIONES</span></th></tr></thead><tbody>
          {loading ? <tr><td colSpan={5}><div className="table-loading"><span className="loading-pulse" />Cargando directorio…</div></td></tr> : visiblePeople.map((persona, index) => <PersonRow key={persona.id_persona} persona={persona} index={index} onEdit={onEdit} onDelete={onDelete} />)}
          {!loading && visiblePeople.length === 0 && <EmptyPeopleState total={people.length} onCreate={onCreate} />}
        </tbody></table></div>
        <div className="panel-footer"><span>Mostrando <strong>{visiblePeople.length}</strong> de <strong>{people.length}</strong> registros</span><span>Los datos se guardan en PostgreSQL <span className="footer-separator">·</span> API Persona</span></div>
      </section>

      <footer className="page-footer"><span>UN SISTEMA PARA CUIDAR LO QUE COMPARTIMOS</span><span>PERSONAS <b>01</b> / 04</span></footer>
    </>
  );
}

function formatCount(count: number, loading: boolean) {
  if (loading) return '—';
  return count.toString().padStart(2, '0');
}

function PersonRow({
  persona,
  index,
  onEdit,
  onDelete,
}: {
  persona: Persona;
  index: number;
  onEdit: (persona: Persona) => void;
  onDelete: (persona: Persona) => void;
}) {
  const date = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(new Date(persona.fecha_creacion));
  const stateClass = persona.estado ? 'state-active' : 'state-inactive';
  const stateLabel = persona.estado ? 'Activa' : 'Inactiva';
  return (
    <tr>
      <td><div className="person-cell"><span className={`person-avatar avatar-tone-${index % 4}`}>{initials(persona)}</span><span><strong>{persona.nombres} {persona.apellidos}</strong><small>Registrada el {date}</small></span></div></td>
      <td><span className="id-code">{persona.identificacion}</span></td>
      <td><span className="contact-email">{persona.correo}</span><small className="contact-phone">{persona.telefono || 'Sin teléfono'}</small></td>
      <td><span className={`state-pill ${stateClass}`}><span />{stateLabel}</span></td>
      <td><div className="row-actions"><button className="icon-button" aria-label={`Editar a ${persona.nombres}`} onClick={() => onEdit(persona)}><Icon name="edit" size={16} /></button><button className="icon-button icon-danger" aria-label={`Eliminar a ${persona.nombres}`} onClick={() => onDelete(persona)}><Icon name="trash" size={16} /></button></div></td>
    </tr>
  );
}

function EmptyPeopleState({ total, onCreate }: { total: number; onCreate: () => void }) {
  const isEmpty = total === 0;
  const title = isEmpty ? 'El directorio está por comenzar' : 'No encontramos coincidencias';
  const description = isEmpty ? 'Agrega la primera persona para poner en marcha este espacio.' : 'Prueba con otro nombre, correo o identificación.';
  return (
    <tr><td colSpan={5}><div className="empty-state"><span className="empty-icon"><Icon name="people" size={23} /></span><strong>{title}</strong><p>{description}</p>{isEmpty && <button className="text-link" onClick={onCreate}>Crear primer registro <Icon name="arrow" size={15} /></button>}</div></td></tr>
  );
}

function App() {
  const [activeView, setActiveView] = useState<'people' | 'roles'>('people');
  const [people, setPeople] = useState<Persona[]>([]);
  const [connection, setConnection] = useState<ConnectionState>('loading');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [notice, setNotice] = useState('');

  async function loadPeople() {
    setLoading(true);
    try {
      setPeople(await personaApi.list());
      setConnection('online');
    } catch {
      setConnection('offline');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPeople();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeCount = people.filter((persona) => persona.estado).length;
  const inactiveCount = people.length - activeCount;
  const visiblePeople = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es');
    return people.filter((persona) => {
      const matchesFilter = filter === 'all' || persona.estado === (filter === 'active');
      const matchesSearch = !query || [persona.nombres, persona.apellidos, persona.identificacion, persona.correo, persona.telefono ?? '']
        .some((field) => field.toLocaleLowerCase('es').includes(query));
      return matchesFilter && matchesSearch;
    });
  }, [filter, people, search]);

  async function savePersona(input: CreatePersonaInput) {
    setSaving(true);
    try {
      if (drawer?.kind === 'edit') {
        await personaApi.update(drawer.persona.id_persona, input);
        setNotice('Ficha actualizada correctamente');
      } else {
        await personaApi.create(input);
        setNotice('Persona agregada al directorio');
      }
      setDrawer(null);
      await loadPeople();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo guardar el registro');
    } finally {
      setSaving(false);
    }
  }

  async function deletePersona(persona: Persona) {
    if (!window.confirm(`¿Eliminar a ${persona.nombres} ${persona.apellidos}?`)) return;
    try {
      await personaApi.remove(persona.id_persona);
      setNotice('Registro eliminado');
      await loadPeople();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo eliminar el registro');
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">B<span>.</span></div><div><strong>Biblioteca</strong><small>SISTEMA DE GESTIÓN</small></div></div>
        <div className="sidebar-rule" />
        <div className="nav-label">ESPACIO DE TRABAJO</div>
        <nav className="side-nav" aria-label="Navegación principal">
          <button className="nav-item"><Icon name="overview" /><span>Resumen</span><span className="nav-soon">·</span></button>
          <button className={`nav-item ${activeView === 'people' ? 'nav-item-active' : ''}`} onClick={() => setActiveView('people')}><Icon name="people" /><span>Personas</span>{activeView === 'people' && <span className="nav-active-mark" />}</button>
          <button className={`nav-item ${activeView === 'roles' ? 'nav-item-active' : ''}`} onClick={() => setActiveView('roles')}><Icon name="roles" /><span>Roles</span>{activeView === 'roles' && <span className="nav-active-mark" />}</button>
          <button className="nav-item nav-item-disabled" disabled title="Disponible en el siguiente incremento"><Icon name="catalog" /><span>Catálogo</span><span className="nav-soon">PRONTO</span></button>
          <button className="nav-item nav-item-disabled" disabled title="Disponible en el siguiente incremento"><Icon name="loans" /><span>Préstamos</span><span className="nav-soon">PRONTO</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="note-index">01</span><p>Una biblioteca empieza por las personas que la hacen vivir.</p></div>
          <div className="workspace-status"><span className={`status-dot status-${connection}`} /><div><strong>{connection === 'online' ? 'API conectada' : connection === 'offline' ? 'API sin conexión' : 'Conectando…'}</strong><small>localhost:3000</small></div><button className="mini-retry" onClick={() => void loadPeople()} aria-label="Reintentar conexión"><Icon name="retry" size={15} /></button></div>
          <div className="sidebar-footer">LABORATORIO 02 <span>·</span> 2026</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span>GESTIÓN</span><span className="crumb-slash">/</span><strong>{activeView === 'people' ? 'PERSONAS' : 'ROLES'}</strong></div><div className="user-chip"><span className="user-avatar">BG</span><span>Equipo bibliotecario</span><span className="user-caret">⌄</span></div></header>
        <div className="page-wrap">
          {activeView === 'roles' ? <RoleManagement /> : <PersonWorkspace
            people={people}
            visiblePeople={visiblePeople}
            connection={connection}
            loading={loading}
            activeCount={activeCount}
            inactiveCount={inactiveCount}
            search={search}
            filter={filter}
            onSearch={setSearch}
            onFilter={setFilter}
            onCreate={() => setDrawer({ kind: 'create' })}
            onRetry={() => void loadPeople()}
            onEdit={(persona) => setDrawer({ kind: 'edit', persona })}
            onDelete={(persona) => void deletePersona(persona)}
          />}
        </div>
      </main>

      {drawer && <PersonDrawer key={drawer.kind === 'edit' ? drawer.persona.id_persona : 'new-person'} state={drawer} saving={saving} onClose={() => setDrawer(null)} onSubmit={savePersona} />}
      {notice && <div className="toast" role="status"><span className="toast-mark"><Icon name="check" size={14} /></span>{notice}</div>}
    </div>
  );
}

export default App;
