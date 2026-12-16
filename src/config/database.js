const { PrismaClient } = require('@prisma/client');
const { resolveDatabaseUrl } = require('./databaseUrl');

const db = new PrismaClient({
  datasources: {
    db: {
      url: resolveDatabaseUrl()
    }
  }
});

module.exports = db;
