import { z } from 'zod';
import { request } from './client';
import { nothingSchema } from './schemas';

/** Sends a login code. The answer is the same whether or not the email has an account. */
export const requestCode = (email: string) => request('POST', '/auth/codes', z.object({ sent: z.literal(true) }), { body: { email } });
export const logIn = (email: string, code: string) => request('POST', '/auth/login', z.object({ has_profile: z.boolean(), token: z.string().min(1) }), { body: { email, code } });
export const logOut = () => request('POST', '/auth/logout', nothingSchema);
export const logOutEverywhere = () => request('POST', '/auth/logout-everywhere', nothingSchema);
