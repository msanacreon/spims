import { DataTypes, Sequelize } from 'sequelize';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dialect = process.env.DB_DIALECT || 'sqlite';

export const sequelize = dialect === 'mysql'
  ? new Sequelize(process.env.DB_NAME || 'TransitProDB', process.env.DB_USER || 'root', process.env.DB_PASSWORD || '', {
      host: process.env.DB_HOST || 'localhost',
      dialect: 'mysql',
      logging: false
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, '..', 'data', 'TransitProDB.sqlite'),
      logging: false
    });

export const User = sequelize.define('User', {
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false
  }
});

export const Supplier = sequelize.define('Supplier', {
  SupplierName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  Phone: {
    type: DataTypes.STRING,
    allowNull: false
  }
});

export const SparePart = sequelize.define('SparePart', {
  PartName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  UnitPrice: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: { min: 0 }
  },
  QuantityInStock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 }
  }
});

export const StockIn = sequelize.define('StockIn', {
  StockInDate: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  QuantityReceived: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 }
  }
});

export const StockOut = sequelize.define('StockOut', {
  StockOutDate: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  QuantityIssued: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 }
  }
});

Supplier.hasMany(SparePart, { foreignKey: { allowNull: false } });
SparePart.belongsTo(Supplier);

SparePart.hasMany(StockIn, { foreignKey: { allowNull: false }, onDelete: 'CASCADE' });
StockIn.belongsTo(SparePart);

SparePart.hasMany(StockOut, { foreignKey: { allowNull: false }, onDelete: 'CASCADE' });
StockOut.belongsTo(SparePart);

export async function initDatabase() {
  await sequelize.sync();
}
