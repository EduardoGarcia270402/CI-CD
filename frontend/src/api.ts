import type {
  CreatePersonaInput,
  Persona,
  UpdatePersonaInput,
} from './types';

const API_BASE = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `La API respondió ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) message = body.message.join(' ');
      else if (body.message) message = body.message;
    } catch {
      // Mantiene el mensaje HTTP cuando el servidor no devuelve JSON.
    }
    throw new Error(message);
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

export const personaApi = {
  list: () => request<Persona[]>('/persona'),
  create: (input: CreatePersonaInput) =>
    request<Persona>('/persona', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (id: string, input: UpdatePersonaInput) =>
    request<Persona>(`/persona/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  remove: (id: string) =>
    request<void>(`/persona/${id}`, { method: 'DELETE' }),
};
