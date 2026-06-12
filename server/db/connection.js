const path = require('path');
const { config } = require('../config');

let db = null;

async function initialize(dbPath) {
  const { createDatabase } = require('./sqlite-wrapper');
  db = await createDatabase(dbPath || path.resolve(config.dbPath));
  return db;
}

function getDB() {
  if (!db) throw new Error('Database not initialized. Call initialize() first.');
  return db;
}

function closeDB() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { initialize, getDB, closeDB };
