// ─── Constantes del negocio ──────────────────────────────────────────────────

/**
 * IVA fijo de Venezuela (16%).
 * No es editable por el administrador: se aplica siempre a las facturas.
 */
export const IVA_RATE = 0.16;

/** IVA expresado en porcentaje, para mostrar en la interfaz. */
export const IVA_PERCENT = Math.round(IVA_RATE * 100);
