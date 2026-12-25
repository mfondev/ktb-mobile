import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import type { SetInput } from '@/lib/shared';
import type { SessionView } from '@/services/schemas';

/** The latest unsent change to one set. There is only ever one for each person and set. */
export interface PendingSet {
  /** `<user>:<session exercise>:<set number>` */
  key: string;
  user_id: string;
  session_id: string;
  /** `null` means that the person cleared this set. */
  input: SetInput | null;
  session_exercise_id: string;
  set_number: number;
  recorded_at: string;
  client_id: string;
  /** Why the server refused it for good. The set stays on the phone, so nothing is lost. */
  refused: string | null;
  /** The server has it. It stays until a fresh copy of the workout shows it, so it never flickers away. */
  sent: boolean;
}
export interface PendingFinish {
  session_id: string;
  user_id: string;
  sent: boolean;
}
type SetRow = Omit<PendingSet, 'input' | 'sent'> & { input: string | null; sent: number };

const tables = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS sets (key TEXT PRIMARY KEY, user_id TEXT NOT NULL, session_id TEXT NOT NULL, session_exercise_id TEXT NOT NULL, set_number INTEGER NOT NULL,
    input TEXT, recorded_at TEXT NOT NULL, client_id TEXT NOT NULL, refused TEXT, sent INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS finishes (session_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sessions (id TEXT NOT NULL, user_id TEXT NOT NULL, view TEXT NOT NULL, PRIMARY KEY (id, user_id));
`;

/**
 * Workouts and sets on this phone. It uses SQLite's direct calls on purpose: when a tap on "Done"
 * returns, the set is already on the disk, even if the app is closed a moment later.
 */
export class WorkoutStore {
  private readonly db: SQLiteDatabase;

  constructor(name = 'ktb-workouts.db') {
    this.db = openDatabaseSync(name);
    this.db.execSync(tables);
  }
  close(): void {
    this.db.closeSync();
  }

  putSet(set: PendingSet): void {
    this.db.runSync(
      'INSERT OR REPLACE INTO sets (key, user_id, session_id, session_exercise_id, set_number, input, recorded_at, client_id, refused, sent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [set.key, set.user_id, set.session_id, set.session_exercise_id, set.set_number, set.input && JSON.stringify(set.input), set.recorded_at, set.client_id, set.refused, set.sent ? 1 : 0],
    );
  }
  /** Everything that one person still has here, the oldest first. */
  sets(user: string, session?: string): PendingSet[] {
    const rows = session
      ? this.db.getAllSync<SetRow>('SELECT * FROM sets WHERE user_id = ? AND session_id = ? ORDER BY recorded_at', [user, session])
      : this.db.getAllSync<SetRow>('SELECT * FROM sets WHERE user_id = ? ORDER BY recorded_at', [user]);
    return rows.map(({ input, sent, ...row }) => ({ ...row, input: input ? (JSON.parse(input) as SetInput) : null, sent: sent === 1 }));
  }
  /** Marks one version of a set. A newer change to the same set is left alone. */
  markSet({ key, client_id }: Pick<PendingSet, 'key' | 'client_id'>, mark: { sent: true } | { refused: string }): void {
    if ('sent' in mark) this.db.runSync('UPDATE sets SET sent = 1 WHERE key = ? AND client_id = ?', [key, client_id]);
    else this.db.runSync('UPDATE sets SET refused = ? WHERE key = ? AND client_id = ?', [mark.refused, key, client_id]);
  }
  dropSet({ key, client_id }: Pick<PendingSet, 'key' | 'client_id'>): void {
    this.db.runSync('DELETE FROM sets WHERE key = ? AND client_id = ?', [key, client_id]);
  }

  putFinish({ session_id, user_id, sent }: PendingFinish): void {
    this.db.runSync('INSERT OR REPLACE INTO finishes (session_id, user_id, sent) VALUES (?, ?, ?)', [session_id, user_id, sent ? 1 : 0]);
  }
  finishes(user: string): PendingFinish[] {
    return this.db.getAllSync<{ session_id: string; user_id: string; sent: number }>('SELECT * FROM finishes WHERE user_id = ?', [user]).map((row) => ({ ...row, sent: row.sent === 1 }));
  }
  dropFinish(session: string): void {
    this.db.runSync('DELETE FROM finishes WHERE session_id = ?', [session]);
  }

  /** Keeps the last copy of a workout, so that it opens without a connection. */
  keepView(user: string, view: SessionView): void {
    this.db.runSync('INSERT OR REPLACE INTO sessions (id, user_id, view) VALUES (?, ?, ?)', [view.id, user, JSON.stringify(view)]);
  }
  view(user: string, session: string): SessionView | null {
    const row = this.db.getFirstSync<{ view: string }>('SELECT view FROM sessions WHERE id = ? AND user_id = ?', [session, user]);
    return row ? (JSON.parse(row.view) as SessionView) : null;
  }
  /** Removes everything, for someone who logs out or deletes their account. */
  clear(user: string): void {
    for (const table of ['sets', 'finishes', 'sessions']) this.db.runSync(`DELETE FROM ${table} WHERE user_id = ?`, [user]);
  }
}

let store: WorkoutStore | undefined;
export const workoutStore = (): WorkoutStore => (store ??= new WorkoutStore());
