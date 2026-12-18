function resolveDatabaseUrl(env = process.env) {
  if (env.DATABASE_URL) {
    let databaseUrl;
    try {
      databaseUrl = new URL(env.DATABASE_URL);
    } catch (error) {
      throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
    }

    if (
      !['postgres:', 'postgresql:'].includes(databaseUrl.protocol)
      || !databaseUrl.hostname
      || !databaseUrl.username
      || !databaseUrl.pathname
      || databaseUrl.pathname === '/'
    ) {
      throw new Error('DATABASE_URL must use postgres:// or postgresql:// and include a host, username, and database name.');
    }

    return env.DATABASE_URL;
  }

  const port = Number(env.DB_PORT || 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid port number between 1 and 65535.');
  }

  const databaseUrl = new URL('postgresql://localhost');
  databaseUrl.hostname = env.DB_HOST || 'localhost';
  databaseUrl.port = String(port);
  databaseUrl.username = env.DB_USER || 'postgres';
  databaseUrl.password = env.DB_PASSWORD || '';
  databaseUrl.pathname = `/${env.DB_NAME || 'labfix'}`;
  return databaseUrl.toString();
}

module.exports = { resolveDatabaseUrl };
