const test = require('node:test');
const assert = require('node:assert/strict');
const mysql = require('mysql2/promise');
const db = require('../src/config/database');

const createDatabaseConfig = db.createDatabaseConfig;

test('DATABASE_URL takes priority and mysql2 parses its connection details', async (t) => {
  const config = createDatabaseConfig({
    DATABASE_URL: 'mysql://lab%40user:p%40ss%3Aword@db.example.test:3307/labfix_prod',
    DB_HOST: 'localhost',
    DB_PORT: '3306',
    DB_USER: 'root',
    DB_PASSWORD: 'local-password',
    DB_NAME: 'labfix'
  });
  const pool = mysql.createPool(config);
  t.after(() => pool.end());

  const connectionConfig = pool.pool.config.connectionConfig;
  assert.equal(connectionConfig.host, 'db.example.test');
  assert.equal(connectionConfig.port, 3307);
  assert.equal(connectionConfig.user, 'lab@user');
  assert.equal(connectionConfig.password, 'p@ss:word');
  assert.equal(connectionConfig.database, 'labfix_prod');
});

test('local database environment variables remain supported', () => {
  const config = createDatabaseConfig({
    DB_HOST: '127.0.0.1',
    DB_PORT: '3307',
    DB_USER: 'local-user',
    DB_PASSWORD: 'local-password',
    DB_NAME: 'labfix_local'
  });

  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 3307);
  assert.equal(config.user, 'local-user');
  assert.equal(config.password, 'local-password');
  assert.equal(config.database, 'labfix_local');
});

test('invalid DATABASE_URL is rejected without echoing credentials', () => {
  assert.throws(
    () => createDatabaseConfig({ DATABASE_URL: 'not-a-valid-url-with-secret' }),
    {
      message: 'DATABASE_URL must be a valid MySQL connection URL.',
      name: 'Error'
    }
  );
});

test('non-MySQL URLs are rejected', () => {
  assert.throws(
    () => createDatabaseConfig({ DATABASE_URL: 'postgres://user:password@db.example.test/labfix' }),
    /DATABASE_URL must use mysql:\/\//
  );
});

test('invalid local database port is rejected', () => {
  assert.throws(
    () => createDatabaseConfig({ DB_PORT: 'not-a-port' }),
    /DB_PORT must be a valid port number/
  );
});
