/*
 * Etiqueta legible en español de cada rol. Es el único mapa de nombres de rol del panel:
 * la barra superior, el modal de configuración, la bandeja de emergencias y administración
 * lo consumen. Texto de trabajo; Producto confirma la redacción final.
 */
import type { Rol } from '@ai27-tech/contracts/roles';

export const ETIQUETAS_ROL: Record<Rol, string> = {
  cliente: 'Cliente',
  jefe_operativo: 'Jefe Operativo',
  monitorista: 'Monitorista',
  supervisor: 'Supervisor',
  coordinador: 'Coordinador',
  ejecutivo: 'Ejecutivo',
  reaccion: 'Reacción',
  administrador: 'Administrador',
  cotizacion: 'Cotización',
};
