const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sequelize } = require('./models');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const mangaRoutes = require('./routes/manga');

const app = express();

app.use(cors());
app.use((req, res, next) => {
  console.log(`📡 [${req.method}] ${req.url} - Body:`, req.body);
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', mangaRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Doctruyen API is running!', version: '1.0.0' });
});

const PORT = process.env.PORT || 3000;
const DB_CONNECT_RETRIES = Number(process.env.DB_CONNECT_RETRIES || 30);
const DB_CONNECT_RETRY_DELAY_MS = Number(process.env.DB_CONNECT_RETRY_DELAY_MS || 2000);

const startServer = async () => {
  for (let attempt = 1; attempt <= DB_CONNECT_RETRIES; attempt += 1) {
    try {
      await sequelize.authenticate();
      console.log('✅ Kết nối database thành công');
      
      // Tự động kiểm tra và thêm cột reset_token, reset_token_expires nếu chưa có
      try {
        const queryInterface = sequelize.getQueryInterface();
        const tableDefinition = await queryInterface.describeTable('users');
        const { DataTypes } = require('sequelize');
        
        if (!tableDefinition.reset_token) {
          await queryInterface.addColumn('users', 'reset_token', {
            type: DataTypes.STRING(255),
            allowNull: true,
          });
          console.log('🔹 Đã tự động thêm cột reset_token vào bảng users');
        }
        if (!tableDefinition.reset_token_expires) {
          await queryInterface.addColumn('users', 'reset_token_expires', {
            type: DataTypes.DATE,
            allowNull: true,
          });
          console.log('🔹 Đã tự động thêm cột reset_token_expires vào bảng users');
        }
      } catch (migrationError) {
        console.error('❌ Lỗi tự động nâng cấp schema database (users):', migrationError.message);
      }

      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
      });
      return;
    } catch (err) {
      console.error(
        `❌ Kết nối database thất bại (${attempt}/${DB_CONNECT_RETRIES}):`,
        err.message
      );

      if (attempt === DB_CONNECT_RETRIES) {
        process.exit(1);
      }

      await new Promise(resolve => setTimeout(resolve, DB_CONNECT_RETRY_DELAY_MS));
    }
  }
};

startServer();
