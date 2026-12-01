export interface Persona {
  id_persona: string;
  nombres: string;
  apellidos: string;
  identificacion: string;
  correo: string;
  telefono: string | null;
  estado: boolean;
  fecha_creacion: string;
}

export interface CreatePersonaInput {
  nombres: string;
  apellidos: string;
  identificacion: string;
  correo: string;
  telefono?: string;
}

export interface UpdatePersonaInput extends Partial<CreatePersonaInput> {
  estado?: boolean;
}
