import { z } from 'zod';
import type { ReportReason } from '@/lib/shared';
import { request } from './client';
import { blockedSchema, nothingSchema, partnerSchema, personSchema } from './schemas';

const connected = z.object({ conversation_id: z.string().nullable() });
const token = z.object({ token: z.string() });

export const getPartners = () => request('GET', '/partners', z.array(partnerSchema));
/** Asks someone by username. The answer never tells whether the username exists. */
export const requestPartner = (username: string) => request('POST', '/partners/requests', z.object({ sent: z.literal(true) }), { body: { username } });
export const answerRequest = (id: string, accept: boolean) => request('PATCH', `/partners/requests/${id}`, connected, { body: { accept } });
export const removePartner = (id: string) => request('DELETE', `/partners/${id}`, nothingSchema);
export const getBlocked = () => request('GET', '/partners/blocks', z.array(blockedSchema));
export const blockPerson = (user_id: string) => request('POST', '/partners/blocks', nothingSchema, { body: { user_id } });
export const unblockPerson = (id: string) => request('DELETE', `/partners/blocks/${id}`, nothingSchema);
export const reportPerson = (report: { user_id: string; reason: ReportReason; details: string | null; message_id: string | null }) => request('POST', '/partners/reports', z.object({ sent: z.literal(true) }), { body: report });
export const getInviteLink = () => request('GET', '/partners/invite-link', token);
export const renewInviteLink = () => request('POST', '/partners/invite-link', token);
export const peekPartnerInvite = (link: string) => request('GET', `/partners/invites/${link}`, personSchema.nullable());
export const acceptPartnerInvite = (link: string) => request('POST', `/partners/invites/${link}/accept`, connected);
