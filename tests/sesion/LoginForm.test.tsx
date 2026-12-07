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
