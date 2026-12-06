require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error('FATAL: JWT_SECRET must be set cleanly in .env (at least 24 characters).');
  process.exit(1);
}

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`ShopSphere API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start ShopSphere server:', error.message);
    process.exit(1);
  }
};

startServer();
