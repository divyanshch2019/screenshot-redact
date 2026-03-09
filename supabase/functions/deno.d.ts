// Minimal ambient declarations for Deno Edge Runtime globals.
// This file enables VSCode TypeScript support without requiring the Deno extension.
// The actual runtime is Deno — these declarations mirror the subset used in PixelCloak functions.

declare namespace Deno {
  const env: {
    get(key: string): string | undefined
  }

  function serve(handler: (req: Request) => Response | Promise<Response>): void
}
