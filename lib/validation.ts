// ─── Validación de datos compartida (cliente + servidor) ─────────────────────
// Reglas de negocio centralizadas:
//   · Los campos numéricos solo aceptan números (nada de letras).
//   · Los teléfonos deben ser completos y de formato venezolano (celular 04XX
//     con prefijo de operador válido o fijo 02XX con área válida).
//   · Los correos deben tener un formato válido.

// ─── Prefijos de operadores móviles de Venezuela (04XX) ──────────────────────
export const VE_MOBILE_PREFIXES = [
  '412', // Movistar
  '414', // Movistar
  '416', // Movistar
  '424', // Digitel
  '426', // Digitel
] as const;

// ─── Códigos de área de líneas fijas de Venezuela (02XX) ─────────────────────
export const VE_LANDLINE_AREA_CODES = [
  '212', // Caracas
  '241', // Valencia / Carabobo
  '242', // Maracay
  '251', // Barquisimeto
  '257', // San Cristóbal
  '261', // Maracaibo
  '262', // Acarigua
  '263', // Barinas
  '264', // San Felipe
  '265', // Maturín
  '266', // Guanare
  '267', // San Fernando de Apure
  '268', // El Tigre
  '269', // Caripito
] as const;

export const VE_MOBILE_PREFIX_LIST = VE_MOBILE_PREFIXES.join(', ');
export const VE_LANDLINE_AREA_LIST = VE_LANDLINE_AREA_CODES.join(', ');

export interface ValidationResult {
  valid: boolean;
  /** Mensaje en español para mostrar junto al campo. */
  error?: string;
  /** Valor ya normalizado (sin espacios ni guiones). */
  value?: string;
}

const OK: ValidationResult = { valid: true };

// ─── Utilidades de dígitos ───────────────────────────────────────────────────

/** Deja únicamente los dígitos de una cadena. */
export function onlyDigits(value: string): string {
  return (value ?? '').replace(/\D/g, '');
}

/**
 * Normaliza un teléfono venezolano a 11 dígitos con cero inicial.
 *   "0424-449-0854"  → "04244490854"
 *   "+58 414-497-6027" → "041444976027"
 *   "4144976027"     → "04144976027"
 */
export function normalizePhone(raw: string): string {
  let digits = onlyDigits(raw);

  // Prefijo internacional +58 (12 dígitos) → se convierte a 11 con cero inicial.
  if (digits.startsWith('58') && digits.length === 12) {
    digits = `0${digits.slice(2)}`;
  }
  // Número local de 10 dígitos (sin el 0 inicial) → se le agrega.
  if (digits.length === 10) {
    digits = `0${digits}`;
  }
  return digits;
}

/**
 * Deja únicamente los caracteres válidos de un campo numérico.
 * @param allowDecimal  si `true` permite un solo punto decimal.
 */
export function sanitizeNumericInput(raw: string, allowDecimal = true): string {
  const cleaned = (raw ?? '').replace(/[^\d.]/g, '');
  if (!allowDecimal) return cleaned.replace(/\./g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 2) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

/**
 * Deja únicamente los caracteres válidos de un campo de teléfono:
 * dígitos y separadores (espacio, guion, paréntesis, +).
 */
export function sanitizePhoneInput(raw: string): string {
  return (raw ?? '').replace(/[^\d\s\-()+]/g, '');
}

/** ¿El texto contiene algún carácter que no sea un número (ignorando punto)? */
export function hasNonNumericChars(raw: string, allowDecimal = true): boolean {
  if (!allowDecimal) return /\D/.test(raw ?? '');
  return /[^\d.]/.test(raw ?? '');
}

// ─── Teléfonos ──────────────────────────────────────────────────────────────

/**
 * Valida un teléfono venezolano.
 * Acepta celulares (0412, 0414, 0416, 0424, 0426) y fijos (0212, 0241, ...).
 */
export function validateVenezuelanPhone(
  raw: string,
  opts: { required?: boolean } = {}
): ValidationResult {
  const { required = false } = opts;
  const input = (raw ?? '').trim();

  if (!input) {
    return required
      ? { valid: false, error: 'El teléfono es obligatorio.' }
      : OK;
  }

  // 1. Solo números (se permiten espacios, guiones, paréntesis y + como separadores).
  if (/[^\d\s\-()+]/.test(input)) {
    return { valid: false, error: 'El teléfono solo puede contener números.' };
  }

  const digits = normalizePhone(input);

  // 2. Largo obligatorio: 11 dígitos (0424-449-0854).
  if (digits.length !== 11) {
    return {
      valid: false,
      error: 'El teléfono debe tener 10 dígitos. Ej: 0412-123-4567.',
    };
  }

  // 3. Prefijo de operador / código de área válido.
  const prefix = digits.slice(1, 4);
  const isMobile = digits.startsWith('04');

  if (isMobile) {
    if (!(VE_MOBILE_PREFIXES as readonly string[]).includes(prefix)) {
      return {
        valid: false,
        error: `Ese prefijo no existe. Los celulares válidos empiezan por ${VE_MOBILE_PREFIX_LIST}.`,
      };
    }
  } else if (digits.startsWith('02')) {
    if (!(VE_LANDLINE_AREA_CODES as readonly string[]).includes(prefix)) {
      return {
        valid: false,
        error: `Ese código de área no existe. Los fijos válidos usan ${VE_LANDLINE_AREA_LIST}.`,
      };
    }
  } else {
    return {
      valid: false,
      error: 'El teléfono debe comenzar por 04 (celular) o 02 (fijo).',
    };
  }

  return { valid: true, value: digits };
}

// ─── Números ─────────────────────────────────────────────────────────────────

export interface NumericOptions {
  required?: boolean;
  /** Valor mínimo permitido. */
  min?: number;
  /** Valor máximo permitido. */
  max?: number;
  /** Solo números enteros (cantidades, por ejemplo). */
  integer?: boolean;
  /** Etiqueta para los mensajes de error. */
  label?: string;
}

/** Valida un campo numérico (sin letras, con rango opcional). */
export function validateNumeric(
  raw: string | number,
  opts: NumericOptions = {}
): ValidationResult {
  const { required = false, min, max, integer = false, label = 'El valor' } = opts;
  const text = typeof raw === 'number' ? String(raw) : (raw ?? '').trim();

  if (!text) {
    return required ? { valid: false, error: `${label} es obligatorio.` } : OK;
  }

  if (integer && text.includes('.')) {
    return { valid: false, error: `${label} debe ser un número entero.` };
  }

  if (hasNonNumericChars(text, !integer)) {
    return { valid: false, error: `${label} solo puede contener números.` };
  }

  const num = Number(text);
  if (!Number.isFinite(num)) {
    return { valid: false, error: `${label} debe ser un número válido.` };
  }

  if (integer && !Number.isInteger(num)) {
    return { valid: false, error: `${label} debe ser un número entero.` };
  }

  if (min !== undefined && num < min) {
    return { valid: false, error: `${label} no puede ser menor que ${min}.` };
  }

  if (max !== undefined && num > max) {
    return { valid: false, error: `${label} no puede ser mayor que ${max}.` };
  }

  return { valid: true, value: String(num) };
}

// ─── Correos ─────────────────────────────────────────────────────────────────

export function validateEmail(
  raw: string,
  opts: { required?: boolean } = {}
): ValidationResult {
  const { required = false } = opts;
  const email = (raw ?? '').trim();

  if (!email) {
    return required ? { valid: false, error: 'El correo electrónico es obligatorio.' } : OK;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, error: 'El correo electrónico no tiene un formato válido.' };
  }

  return { valid: true, value: email.toLowerCase() };
}

// ─── Nombres ─────────────────────────────────────────────────────────────────

export function validateName(
  raw: string,
  opts: { required?: boolean; minLength?: number } = {}
): ValidationResult {
  const { required = false, minLength = 2 } = opts;
  const name = (raw ?? '').trim();

  if (!name) {
    return required ? { valid: false, error: 'El nombre es obligatorio.' } : OK;
  }

  if (name.length < minLength) {
    return {
      valid: false,
      error: `El nombre debe tener al menos ${minLength} caracteres.`,
    };
  }

  return { valid: true, value: name };
}

// ─── Contraseñas ─────────────────────────────────────────────────────────────

export function validatePassword(
  raw: string,
  opts: { minLength?: number } = {}
): ValidationResult {
  const { minLength = 6 } = opts;
  const password = raw ?? '';

  if (!password) {
    return { valid: false, error: 'La contraseña es obligatoria.' };
  }

  if (password.length < minLength) {
    return {
      valid: false,
      error: `La contraseña debe tener al menos ${minLength} caracteres.`,
    };
  }

  return OK;
}
