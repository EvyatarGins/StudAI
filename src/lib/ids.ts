import { randomBytes, randomUUID } from "crypto";

export const newId = () => randomUUID();

/** Short, unambiguous join code students type in class (no 0/O/1/I). */
export function newJoinCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const now = () => new Date().toISOString();
