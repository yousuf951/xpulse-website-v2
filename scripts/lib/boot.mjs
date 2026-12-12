// Runs before first paint so content that animates in starts hidden only when scripts can show it.
// Its hash is allowed in the Content-Security-Policy (render.yaml); scripts/check.mjs keeps the two in step.
import { createHash } from 'node:crypto';

export const BOOT = "document.documentElement.classList.add('js')";
export const BOOT_HASH = `sha256-${createHash('sha256').update(BOOT).digest('base64')}`;
