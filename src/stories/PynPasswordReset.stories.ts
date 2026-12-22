import type { Meta, StoryObj } from '@storybook/vue3'
import PynPasswordResetRequest from '../components/PynPasswordResetRequest.vue'
import PynPasswordResetForm from '../components/PynPasswordResetForm.vue'
import PynTroubleSigningIn from '../components/PynTroubleSigningIn.vue'

const meta: Meta = { title: 'Account/Password reset' }
export default meta

export const RequestForm: StoryObj<typeof PynPasswordResetRequest> = {
  render: (args) => ({
    components: { PynPasswordResetRequest },
    setup: () => ({ args }),
    template: '<PynPasswordResetRequest v-bind="args" />',
  }),
  args: { signInHref: '/signin' },
}
export const RequestSent: StoryObj<typeof PynPasswordResetRequest> = {
  ...RequestForm,
  args: { sent: true, signInHref: '/signin' },
}
export const RequestRateLimited: StoryObj<typeof PynPasswordResetRequest> = {
  ...RequestForm,
  args: { rateLimited: true, retryAfter: 600, signInHref: '/signin' },
}
export const RequestUnavailable: StoryObj<typeof PynPasswordResetRequest> = {
  ...RequestForm,
  args: { unavailable: true, signInHref: '/signin' },
}
export const RequestFailed: StoryObj<typeof PynPasswordResetRequest> = {
  ...RequestForm,
  args: { failed: true, signInHref: '/signin' },
}

export const NewPassword: StoryObj<typeof PynPasswordResetForm> = {
  render: (args) => ({
    components: { PynPasswordResetForm },
    setup: () => ({ args }),
    template: '<PynPasswordResetForm v-bind="args" />',
  }),
  args: { minLength: 10, rules: ['At least 10 characters, at most 256.'] },
}
export const NewPasswordWeak: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { ...NewPassword.args, weakMessage: 'That password is too easy to guess.' },
}
export const NewPasswordRateLimited: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { ...NewPassword.args, rateLimited: true, retryAfter: 600 },
}
export const NewPasswordRateLimitedNoRetry: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { ...NewPassword.args, rateLimited: true },
}
export const NewPasswordFailed: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { ...NewPassword.args, failed: true },
}
export const NewPasswordUnavailable: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { unavailable: true },
}
export const LinkInvalidOrExpired: StoryObj<typeof PynPasswordResetForm> = {
  ...NewPassword,
  args: { invalidLink: true, requestHref: '/forgot-password' },
}

export const TroubleSigningIn: StoryObj<typeof PynTroubleSigningIn> = {
  render: (args) => ({
    components: { PynTroubleSigningIn },
    setup: () => ({ args }),
    template: '<PynTroubleSigningIn v-bind="args" />',
  }),
  args: {
    forgotPasswordHref: '/forgot-password',
    supportLink: { label: 'Contact support', href: '/support' },
    signInHref: '/signin',
  },
}
export const TroubleWithoutReset: StoryObj<typeof PynTroubleSigningIn> = {
  ...TroubleSigningIn,
  args: { signInHref: '/signin' },
}
