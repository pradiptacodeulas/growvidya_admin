/**
 * URL/Route Parameter ID Encoding & Decoding Helper (Base64)
 * Matches growvidya_server/middlewares/paramsDecoder.middleware.js and growvidya_client/src/utils/idHelper.js.
 */

/**
 * Encodes a numeric or string ID to Base64 (e.g. 2 -> "Mg==", 1 -> "MQ==").
 * If the value is already a valid Base64-encoded numeric ID, returns it as-is.
 */
export function encodeParam(id: number | string | null | undefined): string {
  if (id === null || id === undefined) return ""
  const str = String(id).trim()
  if (!str) return ""

  // If already a valid Base64 string representing a positive integer, return as-is
  try {
    const unescaped = decodeURIComponent(str)
    const decoded = atob(unescaped)
    if (/^\d+$/.test(decoded)) {
      const reEncoded = btoa(decoded)
      if (reEncoded === unescaped || reEncoded.replace(/=+$/, "") === unescaped.replace(/=+$/, "")) {
        return unescaped
      }
    }
  } catch {
    // Not Base64 yet — proceed to encode below
  }

  return btoa(str)
}

/**
 * Strictly decodes a Base64-encoded (or raw numeric) route parameter into a positive integer ID.
 * Returns null if the parameter cannot be decoded to a valid positive integer.
 */
export function decodeNumericId(param: string | number | null | undefined): number | null {
  if (param === null || param === undefined) return null
  if (typeof param === "number") {
    return Number.isInteger(param) && param > 0 ? param : null
  }

  const str = String(param).trim()
  if (!str) return null

  // Try Base64 decoding first (matches backend paramsDecoderMiddleware)
  try {
    const unescaped = decodeURIComponent(str)
    const decoded = atob(unescaped)
    if (/^\d+$/.test(decoded)) {
      const reEncoded = btoa(decoded)
      if (reEncoded === unescaped || reEncoded.replace(/=+$/, "") === unescaped.replace(/=+$/, "")) {
        const num = Number(decoded)
        return Number.isSafeInteger(num) && num > 0 ? num : null
      }
    }
  } catch {
    // Fall through to raw numeric check
  }

  if (/^\d+$/.test(str)) {
    const num = Number(str)
    return Number.isSafeInteger(num) && num > 0 ? num : null
  }

  return null
}

/**
 * Returns true if the URL param is an unencoded raw numeric string (e.g. "2").
 */
export function isRawNumericParam(param: string | null | undefined): boolean {
  if (!param) return false
  return /^\d+$/.test(param.trim())
}
