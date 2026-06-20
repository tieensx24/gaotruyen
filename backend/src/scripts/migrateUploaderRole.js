require('dotenv').config();

const { DataTypes } = require('sequelize');
const { sequelize } = require('../models');

async function ensureUploaderRole() {
  await sequelize.query("INSERT IGNORE INTO roles (id, name) VALUES (3, 'uploader')");
}

async function ensureMangaUploaderColumn() {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('mangas');

  if (!table.uploader_id) {
    await queryInterface.addColumn('mangas', 'uploader_id', {
      type: DataTypes.INTEGER,
      allowNull: true,
    });
    console.log('Added mangas.uploader_id');
  }

  const indexes = await queryInterface.showIndex('mangas');
  if (!indexes.some(index => index.name === 'idx_mangas_uploader_id')) {
    await queryInterface.addIndex('mangas', ['uploader_id'], {
      name: 'idx_mangas_uploader_id',
    });
    console.log('Added idx_mangas_uploader_id');
  }

  const [constraints] = await sequelize.query(`
    SELECT CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'mangas'
      AND COLUMN_NAME = 'uploader_id'
      AND REFERENCED_TABLE_NAME = 'users'
  `);

  if (!constraints.length) {
    await queryInterface.addConstraint('mangas', {
      fields: ['uploader_id'],
      type: 'foreign key',
      name: 'fk_mangas_uploader_id',
      references: {
        table: 'users',
        field: 'id',
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
    console.log('Added fk_mangas_uploader_id');
  }
}

async function assignExistingMangasToAdmin() {
  const [admins] = await sequelize.query(`
    SELECT id
    FROM users
    WHERE role_id = 1
    ORDER BY id ASC
    LIMIT 1
  `);

  if (!admins.length) {
    console.log('No admin user found, skipped assigning uploader_id for existing mangas.');
    return;
  }

  const adminId = Number(admins[0].id);
  const [result] = await sequelize.query(`
    UPDATE mangas
    SET uploader_id = :adminId
    WHERE uploader_id IS NULL
  `, {
    replacements: { adminId },
  });

  const affectedRows = Number(result?.affectedRows || 0);
  console.log(`Assigned uploader_id=${adminId} to ${affectedRows} existing mangas.`);
}

async function migrateUploaderRole() {
  await sequelize.authenticate();
  await ensureUploaderRole();
  await ensureMangaUploaderColumn();
  await assignExistingMangasToAdmin();
  console.log('Done. Uploader role migration completed.');
}

migrateUploaderRole()
  .then(async () => {
    await sequelize.close();
    process.exit(0);
  })
  .catch(async error => {
    console.error('Uploader role migration failed:', error);
    try {
      await sequelize.close();
    } catch {}
    process.exit(1);
  });
