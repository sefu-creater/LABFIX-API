require('dotenv').config();

const app = require('./app');
const db = require('./config/database');

const port = Number(process.env.PORT || 3000);

async function start() {
  try {
    await db.$queryRaw`SELECT 1`;
    app.listen(port, '0.0.0.0', () => {
      console.log(`LabFix API listening on http://localhost:${port}`);
      console.log(`Swagger UI: http://localhost:${port}/api-docs`);
    });
  } catch (error) {
    console.error('Unable to start LabFix API: database connection failed.');
    console.error(`Database error code: ${error.errorCode || error.code || error.name || 'UNKNOWN'}`);
    console.error('Check DATABASE_URL or the local DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME settings.');
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

