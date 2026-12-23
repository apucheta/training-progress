export const errorMessage = (cause: unknown): string =>
  cause instanceof Error && cause.message
    ? cause.message
    : 'No se pudo completar. Probar de nuevo.';
