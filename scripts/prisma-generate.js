require('dotenv').config();

const { spawnSync } = require('node:child_process');
const { resolveDatabaseUrl } = require('../src/config/databaseUrl');

const prismaCli = require.resolve('prisma/build/index.js');
const databaseUrl = resolveDatabaseUrl();
const result = spawnSync(
  process.execPath,
  [prismaCli, ...process.argv.slice(2)],
  {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED || databaseUrl
    },
    stdio: 'inherit'
  }
);

if (result.error) {
  console.error('Unable to run Prisma Client generation.');
  process.exitCode = 1;
} else if (result.status !== 0) {
  process.exitCode = result.status || 1;
}
