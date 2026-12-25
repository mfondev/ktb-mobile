/**
 * Stands in for expo-sqlite with Node's own SQLite, so tests run the real SQL. A database lives in
 * memory for as long as the test file, so closing and opening it again is like restarting the app.
 */
const { DatabaseSync } = require('node:sqlite');

const open = new Map();
const plain = (row) => (row ? { ...row } : null);
exports.openDatabaseSync = (name) => {
  if (!open.has(name)) open.set(name, new DatabaseSync(':memory:'));
  const db = open.get(name);
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, values = []) => db.prepare(sql).run(...values),
    getAllSync: (sql, values = []) => db.prepare(sql).all(...values).map(plain),
    getFirstSync: (sql, values = []) => plain(db.prepare(sql).get(...values)),
    closeSync: () => undefined,
  };
};
const kept = new Map();
exports.Storage = {
  getItemSync: (key) => kept.get(key) ?? null,
  setItemSync: (key, value) => void kept.set(key, value),
  removeItemSync: (key) => kept.delete(key),
  clearSync: () => kept.clear(),
};
/** Forgets everything, as a new phone would. */
exports.wipe = () => {
  open.clear();
  kept.clear();
};
