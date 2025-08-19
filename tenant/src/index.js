const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { sequelize } = require('./models');
const logger = require('./utils/logger');
const productsRoutes = require('./routes/products');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  req.tenantId = req.headers['x-tenant-id'];
  req.userRole = req.headers['x-user-role'];
  req.authType = req.headers['x-auth-type'];
  
  if (req.authType === 'user') {
    req.userId = req.headers['x-user-id'];
    req.userEmail = req.headers['x-user-email'];
  } else if (req.authType === 'client') {
    req.clientId = req.headers['x-client-id'];
    req.clientName = req.headers['x-client-name'];
  }
  
  next();
});

app.use('/health', healthRoutes);
app.use('/api/products', productsRoutes);

app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const startServer = async () => {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established');
    
    if (process.env.NODE_ENV !== 'production') {
      await sequelize.sync({ alter: true });
      logger.info('Database synchronized');
    }
    
    app.listen(PORT, () => {
      logger.info(`Tenant service (${process.env.TENANT_ID}) running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();