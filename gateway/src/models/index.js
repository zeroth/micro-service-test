const { Sequelize } = require('sequelize');
const logger = require('../utils/logger');

const sequelize = new Sequelize({
  database: process.env.DB_NAME || 'gateway_db',
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  host: process.env.DB_HOST || 'gateway-db',
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
  logging: (msg) => logger.debug(msg),
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

const User = require('./User')(sequelize);
const ApiClient = require('./ApiClient')(sequelize);
const RefreshToken = require('./RefreshToken')(sequelize);

User.hasMany(RefreshToken, { foreignKey: 'userId', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

ApiClient.hasMany(RefreshToken, { foreignKey: 'clientId', onDelete: 'CASCADE' });
RefreshToken.belongsTo(ApiClient, { foreignKey: 'clientId' });

module.exports = {
  sequelize,
  User,
  ApiClient,
  RefreshToken
};