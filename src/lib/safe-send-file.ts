// Opening a Safe Send attachment in the recipient's browser. The server hands over a short-lived
// link to the encrypted file and that one file's key; the browser decrypts it with WebCrypto.
// Format: iv (12 bytes) ‖ AES-256-GCM ciphertext ‖ tag (16 bytes).

export const SAFE_SEND_FILE_IV_BYTES = 12;

const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

/** The plain file. Throws if the key is wrong or the file was tampered with. */
export async function openSealedFile(sealed: ArrayBuffer, keyBase64: string): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(sealed);
  const key = await crypto.subtle.importKey("raw", fromBase64(keyBase64), "AES-GCM", false, ["decrypt"]);
  return crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, SAFE_SEND_FILE_IV_BYTES) },
    key,
    bytes.slice(SAFE_SEND_FILE_IV_BYTES),
  );
}
