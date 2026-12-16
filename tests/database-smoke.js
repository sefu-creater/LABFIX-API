require('dotenv').config();
const db = require('../src/config/database');

async function smokeTest() {
  const result = await db.$queryRaw`
    SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM equipment) AS equipment,
       (SELECT COUNT(*) FROM reports) AS reports
  `;

  console.log(JSON.stringify({
    connection: 'successful',
    counts: Object.fromEntries(
      Object.entries(result[0]).map(([table, count]) => [table, Number(count)])
    )
  }, null, 2));
}

smokeTest()
  .catch((error) => {
    console.error(`Database smoke test failed (error code: ${error.code || 'UNKNOWN'}).`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
