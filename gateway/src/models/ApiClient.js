const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const ApiClient = sequelize.define('ApiClient', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    clientId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    clientSecret: {
      type: DataTypes.STRING,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    tenantId: {
      type: DataTypes.ENUM('tenant1', 'tenant2'),
      allowNull: false
    },
    redirectUris: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: []
    },
    grantTypes: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: ['authorization_code', 'refresh_token']
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    timestamps: true,
    hooks: {
      beforeCreate: async (client) => {
        if (client.clientSecret) {
          client.clientSecret = await bcrypt.hash(client.clientSecret, 10);
        }
      }
    }
  });

  ApiClient.prototype.validateSecret = async function(secret) {
    return bcrypt.compare(secret, this.clientSecret);
  };

  ApiClient.prototype.toJSON = function() {
    const values = { ...this.get() };
    delete values.clientSecret;
    return values;
  };

  return ApiClient;
};