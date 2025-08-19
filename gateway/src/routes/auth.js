const express = require('express');
const crypto = require('crypto');
const { User, ApiClient, RefreshToken } = require('../models');
const { generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } = require('../utils/jwt');
const logger = require('../utils/logger');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, tenantId } = req.body;
    
    if (!['tenant1', 'tenant2'].includes(tenantId)) {
      return res.status(400).json({ error: 'Invalid tenant ID' });
    }
    
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }
    
    const user = await User.create({
      email,
      password,
      firstName,
      lastName,
      tenantId
    });
    
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();
    
    await RefreshToken.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry()
    });
    
    res.status(201).json({
      user: user.toJSON(),
      accessToken,
      refreshToken
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ where: { email } });
    if (!user || !await user.validatePassword(password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is disabled' });
    }
    
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();
    
    await RefreshToken.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry()
    });
    
    res.json({
      user: user.toJSON(),
      accessToken,
      refreshToken
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    const storedToken = await RefreshToken.findOne({
      where: { token: refreshToken, isRevoked: false },
      include: [User]
    });
    
    if (!storedToken || storedToken.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    
    const user = storedToken.User;
    if (!user || !user.isActive) {
      return res.status(403).json({ error: 'User not found or inactive' });
    }
    
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();
    
    storedToken.isRevoked = true;
    await storedToken.save();
    
    await RefreshToken.create({
      token: newRefreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry()
    });
    
    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      await RefreshToken.update(
        { isRevoked: true },
        { where: { token: refreshToken } }
      );
    }
    
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

router.post('/client/register', async (req, res) => {
  try {
    const { name, tenantId, redirectUris } = req.body;
    
    if (!['tenant1', 'tenant2'].includes(tenantId)) {
      return res.status(400).json({ error: 'Invalid tenant ID' });
    }
    
    const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const clientSecret = crypto.randomBytes(32).toString('hex');
    
    const client = await ApiClient.create({
      clientId,
      clientSecret,
      name,
      tenantId,
      redirectUris: redirectUris || []
    });
    
    res.status(201).json({
      clientId: client.clientId,
      clientSecret,
      name: client.name,
      tenantId: client.tenantId
    });
  } catch (error) {
    logger.error('Client registration error:', error);
    res.status(500).json({ error: 'Client registration failed' });
  }
});

module.exports = router;