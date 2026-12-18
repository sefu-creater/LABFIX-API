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

test('OpenAPI uses the host serving the documentation', async (t) => {
  require('dotenv').config();
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  const app = require('../src/app');
  const server = app.listen(0);
  t.after(() => server.close());

  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;
  const response = await fetch(`${origin}/api-docs.json`);
  const spec = await response.json();
  const apiUrl = new URL(spec.servers[0].url, response.url);

  assert.equal(response.status, 200);
  assert.deepEqual(spec.servers, [{ url: '/api', description: 'Current server' }]);
  assert.equal(apiUrl.origin, origin);
  assert.equal(apiUrl.pathname, '/api');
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
