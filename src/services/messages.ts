import { z } from 'zod';
import { request } from './client';
import { chatSchema, idSchema, messageSchema, nothingSchema } from './schemas';

export const getChats = () => request('GET', '/messages/chats', z.array(chatSchema));
/** The messages of a chat, the newest first. */
export const getMessages = (chat: string, before?: string, limit = 30) => request('GET', `/messages/chats/${chat}?limit=${limit}${before ? `&before=${encodeURIComponent(before)}` : ''}`, z.array(messageSchema));
export const sendMessage = (chat: string, id: string, text: string) => request('POST', `/messages/chats/${chat}`, idSchema, { body: { id, text } });
export const sendWorkout = (chat: string, id: string, session_id: string) => request('POST', `/messages/chats/${chat}/workouts`, idSchema, { body: { id, session_id } });
export const markRead = (chat: string) => request('POST', `/messages/chats/${chat}/read`, nothingSchema);
export const didItToo = (message: string) => request('POST', `/messages/${message}/did-it-too`, z.object({ session_id: z.string() }));
export const deleteMessage = (message: string) => request('DELETE', `/messages/${message}`, nothingSchema);
