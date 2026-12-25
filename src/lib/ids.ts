import { randomUUID } from 'expo-crypto';

/** A unique ID made on this phone. Every set, meal and message carries one, so sending it twice stores it once. */
export const newId = (): string => randomUUID();
