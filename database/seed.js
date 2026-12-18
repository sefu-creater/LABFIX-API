require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../src/config/database');

async function seed() {
  try {
    const password = await bcrypt.hash('Password123!', 12);

    await db.$executeRaw`
      INSERT INTO users (full_name, email, password, role)
      VALUES ('LabFix Administrator', 'admin@labfix.local', ${password}, 'ADMIN'::"UserRole")
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        password = EXCLUDED.password,
        role = EXCLUDED.role
    `;
    await db.$executeRaw`
      INSERT INTO users (full_name, email, password, role)
      VALUES ('LabFix Technician', 'technician@labfix.local', ${password}, 'TECHNICIAN'::"UserRole")
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        password = EXCLUDED.password,
        role = EXCLUDED.role
    `;
    await db.$executeRaw`
      INSERT INTO users (full_name, email, password, role)
      VALUES ('LabFix Student', 'student@labfix.local', ${password}, 'STUDENT'::"UserRole")
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        password = EXCLUDED.password,
        role = EXCLUDED.role
    `;

    await db.$executeRaw`
      INSERT INTO equipment (name, category, location, description, status)
      SELECT 'Microscope', 'Laboratory Instrument', 'Science Laboratory',
             'Compound optical microscope', 'AVAILABLE'
      WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Microscope')
    `;
    await db.$executeRaw`
      INSERT INTO equipment (name, category, location, description, status)
      SELECT 'Computer 01', 'Computer', 'Computer Laboratory',
             'Desktop workstation', 'AVAILABLE'
      WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Computer 01')
    `;

    console.log('Seed completed.');
    console.log('Accounts use password: Password123!');
  } finally {
    await db.$disconnect();
  }
}

seed().catch((error) => {
  console.error(`Seed failed (error code: ${error.code || 'UNKNOWN'}). Check the database connection settings.`);
  process.exit(1);
});

