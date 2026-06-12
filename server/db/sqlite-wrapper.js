/**
 * sql.js wrapper that provides a better-sqlite3 compatible API.
 * sql.js is a pure JavaScript SQLite implementation (compiled from C to WASM),
 * so it works in Electron without any native module compilation.
 */
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

class Statement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this._stmt = null;
  }

  _ensure() {
    if (!this._stmt) {
      this._stmt = this.db.prepare(this.sql);
    }
    return this._stmt;
  }

  get(...params) {
    const stmt = this._ensure();
    if (params.length > 0) stmt.bind(params);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.reset();
      return row;
    }
    stmt.reset();
    return undefined;
  }

  all(...params) {
    const stmt = this._ensure();
    if (params.length > 0) stmt.bind(params);
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.reset();
    return results;
  }

  run(...params) {
    const stmt = this._ensure();
    if (params.length > 0) stmt.bind(params);
    stmt.step();
    stmt.reset();
    const lastInsertRowid = this.db.exec("SELECT last_insert_rowid() as id");
    const id = lastInsertRowid.length > 0 ? lastInsertRowid[0].values[0][0] : 0;
    return {
      lastInsertRowid: id,
      changes: this.db.getRowsModified(),
    };
  }

  finalize() {
    if (this._stmt) {
      this._stmt.free();
      this._stmt = null;
    }
  }
}

class DatabaseWrapper {
  constructor(db, dbPath) {
    this._db = db;
    this._path = dbPath;
    this._prepared = new Set();
    this._save = null;
    this._inTransaction = false;
  }

  _invalidateStatements() {
    for (const stmt of this._prepared) {
      try { stmt._stmt = null; } catch (e) {}
    }
  }

  _doSave() {
    // Skip save during transactions: export() would terminate the transaction.
    // The transaction wrapper saves after commit instead.
    if (this._inTransaction) return;
    if (this._save) {
      this._save();
      // Export closes all prepared statements in sql.js, so invalidate caches
      this._invalidateStatements();
    }
  }

  prepare(sql) {
    const stmt = new Statement(this._db, sql);
    const origRun = stmt.run.bind(stmt);
    const self = this;
    stmt.run = function (...params) {
      const result = origRun(...params);
      self._doSave();
      return result;
    };
    this._prepared.add(stmt);
    return stmt;
  }

  exec(sql) {
    return this._db.exec(sql);
  }

  pragma(sql) {
    const results = this._db.exec(sql);
    if (results.length > 0 && results[0].values.length > 0) {
      const val = results[0].values[0];
      return val.length === 1 ? val[0] : val;
    }
    return undefined;
  }

  transaction(fn) {
    return (...args) => {
      this._inTransaction = true;
      this._db.exec('BEGIN');
      try {
        const result = fn(...args);
        this._db.exec('COMMIT');
        this._inTransaction = false;
        // Save after transaction commit
        this._doSave();
        return result;
      } catch (e) {
        this._inTransaction = false;
        this._db.exec('ROLLBACK');
        throw e;
      }
    };
  }

  close() {
    for (const stmt of this._prepared) {
      try { stmt.finalize(); } catch (e) {}
    }
    this._prepared.clear();
    this._db.close();
  }
}

async function createDatabase(dbPath) {
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file),
  });
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  let db;
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable WAL mode (sql.js supports it via pragma)
  db.run('PRAGMA journal_mode=WAL');
  db.run('PRAGMA foreign_keys=ON');

  const wrapper = new DatabaseWrapper(db, dbPath);

  // Save to file on writes and on close
  const save = () => {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  };

  // Attach save to wrapper so prepare() can trigger it after writes
  wrapper._save = save;

  // Override close to save first
  const origClose = wrapper.close.bind(wrapper);
  wrapper.close = () => {
    save();
    origClose();
  };

  // Save after each write transaction
  const origTransaction = wrapper.transaction.bind(wrapper);
  wrapper.transaction = (fn) => {
    return (...args) => {
      const result = origTransaction(fn)(...args);
      wrapper._doSave();
      return result;
    };
  };

  return wrapper;
}

module.exports = { createDatabase };
