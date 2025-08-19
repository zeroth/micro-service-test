const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const { User, ApiClient } = require('../models');

const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET || 'your-secret-key-change-in-production'
};

const jwtStrategy = new JwtStrategy(jwtOptions, async (payload, done) => {
  try {
    if (payload.type === 'user') {
      const user = await User.findByPk(payload.userId);
      if (user && user.isActive) {
        return done(null, {
          id: user.id,
          email: user.email,
          tenantId: user.tenantId,
          role: user.role,
          type: 'user'
        });
      }
    } else if (payload.type === 'client') {
      const client = await ApiClient.findByPk(payload.clientId);
      if (client && client.isActive) {
        return done(null, {
          id: client.id,
          name: client.name,
          tenantId: client.tenantId,
          role: 'api_client',
          type: 'client'
        });
      }
    }
    return done(null, false);
  } catch (error) {
    return done(error, false);
  }
});

module.exports = { jwtStrategy };