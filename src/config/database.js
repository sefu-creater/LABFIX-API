const mysql = require('mysql2/promise');

function createDatabaseConfig(env = process.env) {
  const poolOptions = {
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: 'Z'
  };

  if (env.DATABASE_URL) {
    let databaseUrl;
    try {
      databaseUrl = new URL(env.DATABASE_URL);
    } catch (error) {
      throw new Error('DATABASE_URL must be a valid MySQL connection URL.');
    }

    if (
      databaseUrl.protocol !== 'mysql:'
      || !databaseUrl.hostname
      || !databaseUrl.username
      || !databaseUrl.pathname
      || databaseUrl.pathname === '/'
    ) {
      throw new Error('DATABASE_URL must use mysql:// and include a host, username, and database name.');
    }

    return { ...poolOptions, uri: env.DATABASE_URL };
  }

  const port = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid port number between 1 and 65535.');
  }

  return {
    ...poolOptions,
    host: env.DB_HOST || 'localhost',
    port,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'labfix'
  };
}

const pool = mysql.createPool(createDatabaseConfig());
pool.createDatabaseConfig = createDatabaseConfig;

module.exports = pool;

