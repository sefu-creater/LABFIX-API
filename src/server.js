require('dotenv').config();

const app = require('./app');
const db = require('./config/database');

const port = Number(process.env.PORT || 3000);

async function start() {
  try {
    await db.query('SELECT 1');
    app.listen(port, () => {
      console.log(`LabFix API listening on http://localhost:${port}`);
      console.log(`Swagger UI: http://localhost:${port}/api-docs`);
    });
  } catch (error) {
    console.error('Unable to start LabFix API: database connection failed.');
    console.error(error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

