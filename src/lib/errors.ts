/** Words for every reason for which a request can be refused. */
const messages: Record<string, string> = {
  offline: 'You are offline. Try again when you have a connection.',
  too_many_requests: 'That is a lot in a short time. Wait a minute, then try again.',
  not_found: 'We could not find that. It may have been removed.',
  not_partners: 'You can only do this with a connected partner.',
  only_the_lead: 'Only the lead can change this.',
  session_full: 'This workout already has two people.',
  session_finished: 'This workout has finished.',
  no_partner: 'There is no partner here to pass the lead to.',
  too_many_exercises: 'This workout has as many exercises as it can hold.',
  username_taken: 'That username is taken. Try another one.',
  name_taken: 'You already have an exercise with this name.',
  invalid: 'Something in there is not right. Check it, then try again.',
  invalid_result: 'Say how many you did, or skip the set.',
  not_signed_in: 'Log in again to carry on.',
  code_invalid: 'That code is wrong, already used or too old. Check it, or send a new code.',
  code_locked: 'Too many tries. Wait a few minutes, then try again.',
  code_wait: 'Wait a minute before you ask for another code.',
  photo_invalid: 'That file is not a photo we can read. Try another one.',
  photo_too_big: 'That photo is too big. Try a smaller one.',
  ai_limit: "You have used today's AI requests. You can still type everything in.",
  ai_failed: 'The estimate did not work. You can try again or type it in.',
  ai_consent: 'Agree to AI estimates first, or type it in.',
};

/** An error with a short code. {@link explain} turns the code into words. */
export class AppError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = 'AppError';
  }
}

export const codeOf = (error: unknown): string | undefined => (error instanceof AppError ? error.code : undefined);

/** Whether a request never reached the server. */
export const isOffline = (error: unknown): boolean => codeOf(error) === 'offline';

/** Turn any error into a short message for the user. Technical details are never shown. */
export const explain = (error: unknown): string => messages[codeOf(error) ?? ''] ?? 'Something went wrong. Try again.';
