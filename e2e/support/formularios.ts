/*
 * Helpers para los campos de fecha y hora de la librería (`DateInput`, `TimePicker`) y para su
 * checkbox, que no se manejan con un simple `fill` o `check`.
 */
import { expect, type Locator, type Page } from '@playwright/test';

/** Fecha futura (días a partir de hoy) en el formato `DDMMAAAA` que teclea el usuario. */
export function fechaEnDias(dias: number): string {
  const fecha = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dia}${mes}${fecha.getFullYear()}`;
}

/**
 * Teclea la fecha en un `DateInput`. El campo la confirma al perder el foco: sin el `Tab`, queda
 * escrita pero sin valor y el formulario sigue marcándola como faltante.
 *
 * TODO: rodeo a un defecto de `DateInput` en `@ai27-tech/ui`. Quitar el `Tab` cuando la
 * librería lo corrija (tarjeta [Librería] DateInput: https://trello.com/c/z7EPPkwd).
 */
export async function teclearFecha(campo: Locator, ddmmaaaa: string): Promise<void> {
  await campo.pressSequentially(ddmmaaaa);
  await campo.press('Tab');
}

/**
 * Elige una hora en un `TimePicker` abriendo su popover. Con `periodo` el campo es de 12 h
 * (creación de viaje); sin él, de 24 h (ETA). `abrir` es el botón «Abrir horas» del campo (hay
 * uno por campo, así que se acota al formulario que corresponda).
 */
export async function elegirHora(
  page: Page,
  abrir: Locator,
  hora: string,
  minutos: string,
  periodo?: 'AM' | 'PM',
): Promise<void> {
  await abrir.click();
  await page.getByRole('listbox', { name: 'Horas' }).getByRole('option', { name: hora }).click();
  await page
    .getByRole('listbox', { name: 'Minutos' })
    .getByRole('option', { name: minutos })
    .click();
  // Los campos de 24 h no tienen columna de AM/PM.
  if (periodo) {
    await page
      .getByRole('listbox', { name: 'AM/PM' })
      .getByRole('option', { name: periodo })
      .click();
  }
  await page.keyboard.press('Escape');
}

/**
 * Marca un checkbox de la librería. El `<input>` real queda oculto tras una caja visible, así que
 * se pulsa su etiqueta y se comprueba el estado.
 */
export async function marcar(fila: Locator): Promise<void> {
  await fila.locator('label').click();
  await expect(fila.getByRole('checkbox')).toBeChecked();
}
