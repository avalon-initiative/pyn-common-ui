import type { PartialMessages } from '../types/i18n.types'

/** A sample Spanish for the sign-in page and the pending-deletion screen, to try the language switch in Storybook and in tests. */
export const SPANISH_SAMPLE: PartialMessages = {
  accountPendingDeletion: {
    title: 'Esta cuenta está programada para eliminarse',
    account: 'La cuenta {user}.',
    deadline: 'Se elimina el {date}. Restáurala antes de esa fecha para conservarla.',
    restore: 'Restaurar cuenta',
  },
  authLayout: {
    line: 'Trabajen juntos, no unos sobre otros.',
    poweredBy: 'Funciona con PYN',
    version: 'Versión {version}',
    linksLabel: 'Enlaces',
  },
  signIn: {
    title: { signIn: 'Iniciar sesión', register: 'Crear una cuenta' },
    heading: { signIn: 'Iniciar sesión', register: 'Crear una cuenta' },
    homeLabel: 'Inicio',
    username: { label: 'Nombre de usuario', canonical: 'Se creará como: {name}' },
    remember: 'Recordar mi nombre de usuario en este dispositivo',
    password: { label: 'Contraseña' },
    staySignedIn: 'Mantener mi sesión iniciada en este dispositivo',
    confirm: { label: 'Confirmar contraseña', mismatch: 'Las contraseñas no coinciden.' },
    invite: { label: 'Código de invitación' },
    email: { labelRequired: 'Correo electrónico', labelOptional: 'Correo electrónico (opcional)' },
    passkey: 'Iniciar sesión con una llave de acceso',
    provider: 'Iniciar sesión con {name}',
    adminSignIn: 'Acceso de administrador',
    newHere: '¿Eres nuevo?',
    alreadyRegistered: '¿Ya tienes cuenta?',
    haveInvitation: 'Tengo una invitación',
  },
}
