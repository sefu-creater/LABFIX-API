const test = require('node:test');
const assert = require('node:assert/strict');

test('LabFix API health endpoint is reachable', async (t) => {
  require('dotenv').config();
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  const app = require('../src/app');
  const server = app.listen(0);
  t.after(() => server.close());

  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.documentation, '/api-docs');
});

test('unknown routes return consistent JSON errors', async (t) => {
  require('dotenv').config();
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  const app = require('../src/app');
  const server = app.listen(0);
  t.after(() => server.close());

  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/missing`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Route not found');
});
