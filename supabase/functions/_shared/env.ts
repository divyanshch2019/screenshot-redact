/**
 * APP_ENV — identifies which environment the edge function is running in.
 *
 * Set via `supabase secrets set APP_ENV=dev|prod --project-ref <ref>`.
 * Defaults to "prod" so production is never accidentally mislabelled.
 */
export const APP_ENV = Deno.env.get('APP_ENV') ?? 'prod'
export const isDev = APP_ENV === 'dev'

/**
 * Prefix for log lines and email subjects — makes it immediately obvious
 * which environment produced a log entry or sent an email.
 *
 * Usage:
 *   console.log(`${envTag} License verified for device ${deviceId}`)
 *   subject: `${envTag}Your PixelCloak Pro license`
 */
export const envTag = isDev ? '[DEV] ' : ''
