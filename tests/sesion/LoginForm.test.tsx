import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { loginMock, estado } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  estado: { error: null as string | null },
}));

vi.mock('@/features/sesion/useLogin', () => ({
  useLogin: () => ({
    submitting: false,
    error: estado.error,
    login: loginMock,
  }),
}));

import LoginForm from '@/features/sesion/LoginForm';

describe('LoginForm', () => {
  beforeEach(() => {
    loginMock.mockReset();
    estado.error = null;
  });

  describe('teclado y lector de pantalla', () => {
    it('anuncia como obligatorios los tres campos', () => {
      render(<LoginForm onSuccess={vi.fn()} />);

      expect(screen.getByPlaceholderText('nombre@empresa.com')).toHaveAttribute(
        'aria-required',
        'true',
      );
      expect(screen.getByPlaceholderText('••••••••')).toHaveAttribute('aria-required', 'true');
      expect(screen.getByPlaceholderText('Código de 6 dígitos')).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('describe el código de segundo factor con un texto de ayuda, no solo con el placeholder', () => {
      render(<LoginForm onSuccess={vi.fn()} />);

      expect(screen.getByPlaceholderText('Código de 6 dígitos')).toHaveAccessibleDescription(
        'Código de 6 dígitos de tu app de autenticación',
      );
    });

    it('lleva el foco al primer campo con error cuando faltan datos', async () => {
      const user = userEvent.setup();
      render(<LoginForm onSuccess={vi.fn()} />);

      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(screen.getByPlaceholderText('nombre@empresa.com')).toHaveFocus();

      await user.type(screen.getByPlaceholderText('nombre@empresa.com'), 'operador@demo.ai27');
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(screen.getByPlaceholderText('••••••••')).toHaveFocus();

      await user.type(screen.getByPlaceholderText('••••••••'), 'demo1234');
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(screen.getByPlaceholderText('Código de 6 dígitos')).toHaveFocus();
    });

    it('devuelve el foco a la contraseña cuando el servidor rechaza el login', async () => {
      const user = userEvent.setup();
      loginMock.mockResolvedValue(false);
      render(<LoginForm onSuccess={vi.fn()} />);

      await user.type(screen.getByPlaceholderText('nombre@empresa.com'), 'operador@demo.ai27');
      await user.type(screen.getByPlaceholderText('••••••••'), 'incorrecta');
      await user.type(screen.getByPlaceholderText('Código de 6 dígitos'), '123456');
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

      expect(screen.getByPlaceholderText('••••••••')).toHaveFocus();
    });

    it('muestra y oculta la contraseña con un botón accesible por teclado', async () => {
      const user = userEvent.setup();
      render(<LoginForm onSuccess={vi.fn()} />);
      const campo = screen.getByPlaceholderText('••••••••');
      expect(campo).toHaveAttribute('type', 'password');

      await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
      expect(campo).toHaveAttribute('type', 'text');

      await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
      expect(campo).toHaveAttribute('type', 'password');
    });
  });

  it('muestra el error del servidor en un aviso con role="alert", no bajo el campo contraseña', () => {
    estado.error = 'Usuario, contraseña o código incorrectos';
    render(<LoginForm onSuccess={vi.fn()} />);

    const aviso = screen.getByRole('alert');
    expect(aviso).toHaveTextContent('Usuario, contraseña o código incorrectos');
    // El campo contraseña no se marca como inválido por un error que no es suyo.
    expect(screen.getByPlaceholderText('••••••••')).not.toBeInvalid();
  });

  it('no muestra aviso mientras no haya error del servidor', () => {
    render(<LoginForm onSuccess={vi.fn()} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('impide el envío cuando ambos campos están vacíos', async () => {
    const user = userEvent.setup();
    render(<LoginForm onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(screen.getByText('El correo electrónico es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('El código de segundo factor es obligatorio.')).toBeInTheDocument();
  });

  it('considera solo espacios como campos vacíos y no emite login', async () => {
    const user = userEvent.setup();
    render(<LoginForm onSuccess={vi.fn()} />);

    await user.type(screen.getByPlaceholderText('nombre@empresa.com'), '   ');
    await user.type(screen.getByPlaceholderText('••••••••'), '   ');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(screen.getByText('El correo electrónico es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
  });

  it('exige el segundo factor antes de enviar (obligatorio en V1, DEC-094)', async () => {
    const user = userEvent.setup();
    render(<LoginForm onSuccess={vi.fn()} />);

    await user.type(screen.getByPlaceholderText('nombre@empresa.com'), 'operador@demo.ai27');
    await user.type(screen.getByPlaceholderText('••••••••'), 'demo1234');
    await user.type(screen.getByPlaceholderText('Código de 6 dígitos'), '   ');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(screen.getByText('El código de segundo factor es obligatorio.')).toBeInTheDocument();
    expect(screen.queryByText(/\(opcional\)/)).not.toBeInTheDocument();
  });

  it('envía correo, contraseña y segundo factor en el mismo request', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue(true);
    const onSuccess = vi.fn();
    render(<LoginForm onSuccess={onSuccess} />);

    await user.type(screen.getByPlaceholderText('nombre@empresa.com'), 'operador@demo.ai27');
    await user.type(screen.getByPlaceholderText('••••••••'), 'demo1234');
    await user.type(screen.getByPlaceholderText('Código de 6 dígitos'), ' 123456 ');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(loginMock).toHaveBeenCalledWith({
      usuario: 'operador@demo.ai27',
      contrasena: 'demo1234',
      segundo_factor: '123456',
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('se presenta como el panel interno, no como el portal de clientes', () => {
    render(<LoginForm onSuccess={vi.fn()} />);

    expect(screen.getByText('Ingresa al panel interno de AI27')).toBeInTheDocument();
    expect(screen.queryByText(/Portal de Clientes/i)).not.toBeInTheDocument();
  });
});
