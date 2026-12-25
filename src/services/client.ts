import type { z } from 'zod';
import { AppError } from '@/lib/errors';
import { answerFromSamples } from '@/mock/server';
import { isOnline } from '@/stores/connection';
import { useDev } from '@/stores/dev';
import { useLogin } from '@/stores/session';

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
/** A photo on this phone. */
export interface PhotoFile {
  uri: string;
  width: number;
  height: number;
}
interface Options {
  body?: Record<string, unknown>;
  photo?: PhotoFile | null;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** What the developer menu's "empty" state turns an answer into: the same shape, with nothing in it. */
function emptied(answer: unknown): unknown {
  if (Array.isArray(answer)) return [];
  if (typeof answer !== 'object' || answer === null || 'members' in answer) return answer;
  return Object.fromEntries(Object.entries(answer).map(([key, value]) => [key, Array.isArray(value) && key !== 'meal_items' ? [] : value]));
}

/**
 * Every screen gets its data through here, and the answer is always checked before it is used.
 * Nothing leaves the phone: the sample data answers. To connect a real API later, replace the one
 * call to `answerFromSamples`.
 */
export async function request<T>(method: Method, path: string, schema: z.ZodType<T>, options: Options = {}): Promise<T> {
  const forced = useDev.getState();
  if (!isOnline()) throw new AppError('offline');
  if (forced.network === 'slow') await wait(2500);
  try {
    if (forced.loginExpired && !path.startsWith('/auth')) {
      forced.set({ loginExpired: false });
      throw new AppError('not_signed_in');
    }
    if (forced.answer === 'error' && method === 'GET') throw new AppError('failed');
    const answer = await answerFromSamples(method, path, options, useLogin.getState().token);
    const checked = schema.safeParse(forced.answer === 'empty' && method === 'GET' ? emptied(answer) : answer);
    if (checked.success) return checked.data;
    // Only the names of the wrong fields are logged. The values can be private.
    console.warn(`An answer from ${method} ${path.split('?')[0]} has the wrong shape`, checked.error.issues.map((issue) => issue.path.join('.')).slice(0, 5));
    throw new AppError('failed');
  } catch (error) {
    if (error instanceof AppError && error.code === 'not_signed_in') useLogin.getState().logOut(true);
    throw error;
  }
}
