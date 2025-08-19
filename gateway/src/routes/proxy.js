const express = require('express');
const axios = require('axios');
const logger = require('../utils/logger');

const router = express.Router();

const TENANT_SERVICES = {
  tenant1: process.env.TENANT1_URL || 'http://tenant1:4001',
  tenant2: process.env.TENANT2_URL || 'http://tenant2:4002'
};

router.all('/*', async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const serviceUrl = TENANT_SERVICES[tenantId];
    
    if (!serviceUrl) {
      return res.status(400).json({ error: 'Invalid tenant configuration' });
    }
    
    const targetUrl = `${serviceUrl}${req.originalUrl}`;
    
    logger.info(`Proxying request to ${tenantId}: ${req.method} ${targetUrl}`);
    
    const headers = {
      ...req.headers,
      'X-Tenant-Id': tenantId,
      'X-User-Role': req.user.role,
      'X-Auth-Type': req.user.type,
      host: undefined,
      'content-length': undefined
    };
    
    if (req.user.type === 'user') {
      headers['X-User-Id'] = req.user.id;
      headers['X-User-Email'] = req.user.email;
    } else if (req.user.type === 'client') {
      headers['X-Client-Id'] = req.user.id;
      headers['X-Client-Name'] = req.user.name;
    }
    
    const config = {
      method: req.method,
      url: targetUrl,
      headers,
      data: req.body,
      params: req.query,
      timeout: 30000
    };
    
    const response = await axios(config);
    
    res.status(response.status).json(response.data);
  } catch (error) {
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      logger.error(`Tenant service unavailable: ${req.user.tenantId}`);
      res.status(503).json({ error: 'Service temporarily unavailable' });
    } else {
      logger.error('Proxy error:', error);
      res.status(500).json({ error: 'Internal proxy error' });
    }
  }
});

module.exports = router;