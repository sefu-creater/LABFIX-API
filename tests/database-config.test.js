const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveDatabaseUrl } = require('../src/config/databaseUrl');

test('DATABASE_URL takes priority over local database variables', () => {
  const url = resolveDatabaseUrl({
    DATABASE_URL: 'mysql://lab%40user:p%40ss%3Aword@db.example.test:3307/labfix_prod',
    DB_HOST: 'localhost',
    DB_PORT: '3306',
    DB_USER: 'root',
    DB_PASSWORD: 'local-password',
    DB_NAME: 'labfix'
  });

  assert.equal(url, 'mysql://lab%40user:p%40ss%3Aword@db.example.test:3307/labfix_prod');
});

test('local database environment variables remain supported', () => {
  const url = new URL(resolveDatabaseUrl({
    DB_HOST: '127.0.0.1',
    DB_PORT: '3307',
    DB_USER: 'local-user',
    DB_PASSWORD: 'local@pass:word',
    DB_NAME: 'labfix_local'
  }));

  assert.equal(url.hostname, '127.0.0.1');
  assert.equal(url.port, '3307');
  assert.equal(decodeURIComponent(url.username), 'local-user');
  assert.equal(decodeURIComponent(url.password), 'local@pass:word');
  assert.equal(decodeURIComponent(url.pathname.slice(1)), 'labfix_local');
});

test('invalid DATABASE_URL is rejected without echoing credentials', () => {
  assert.throws(
    () => resolveDatabaseUrl({ DATABASE_URL: 'not-a-valid-url-with-secret' }),
    {
      message: 'DATABASE_URL must be a valid MySQL connection URL.',
      name: 'Error'
    }
  );
});

test('non-MySQL URLs are rejected', () => {
  assert.throws(
    () => resolveDatabaseUrl({ DATABASE_URL: 'postgres://user:password@db.example.test/labfix' }),
    /DATABASE_URL must use mysql:\/\//
  );
});

test('invalid local database port is rejected', () => {
  assert.throws(
    () => resolveDatabaseUrl({ DB_PORT: 'not-a-port' }),
    /DB_PORT must be a valid port number/
  );
});
