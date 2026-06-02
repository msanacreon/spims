import bcrypt from 'bcryptjs';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import SequelizeStoreFactory from 'connect-session-sequelize';
import { Op } from 'sequelize';
import {
  initDatabase,
  sequelize,
  SparePart,
  StockIn,
  StockOut,
  Supplier,
  User
} from './db.js';
import { noStore, requireAuth } from './middleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const LOW_STOCK_THRESHOLD = Number(process.env.LOW_STOCK_THRESHOLD || 10);
const SequelizeStore = SequelizeStoreFactory(session.Store);
const sessionStore = new SequelizeStore({ db: sequelize });

app.use(helmet());
app.use(noStore);
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(
  session({
    name: 'transitpro.sid',
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 1000 * 60 * 60
    }
  })
);

function cleanUser(user) {
  return { id: user.id, username: user.username };
}

function required(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'TransitPro SPIMS' });
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!required(username) || !required(password) || password.length < 6) {
      return res.status(400).json({ message: 'Username and a password of at least 6 characters are required.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ username: username.trim(), passwordHash });

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.user = cleanUser(user);
      return req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.status(201).json({ user: cleanUser(user) });
      });
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'That username is already registered.' });
    }
    return next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ where: { username } });
    const valid = user ? await bcrypt.compare(password || '', user.passwordHash) : false;
    if (!valid) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.user = cleanUser(user);
      return req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.json({ user: cleanUser(user) });
      });
    });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.user) return res.json({ user: null });
  return res.json({ user: req.session.user });
});

app.post('/api/auth/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('transitpro.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    });
    return res.json({ message: 'Logged out successfully.' });
  });
});

app.get('/api/suppliers', requireAuth, async (_req, res, next) => {
  try {
    res.json(await Supplier.findAll({ order: [['SupplierName', 'ASC']] }));
  } catch (error) {
    next(error);
  }
});

app.post('/api/suppliers', requireAuth, async (req, res, next) => {
  try {
    const { SupplierName, Phone } = req.body;
    if (!required(SupplierName) || !required(Phone)) {
      return res.status(400).json({ message: 'Supplier name and phone are required.' });
    }
    res.status(201).json(await Supplier.create({ SupplierName, Phone }));
  } catch (error) {
    next(error);
  }
});

app.put('/api/suppliers/:id', requireAuth, async (req, res, next) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });
    await supplier.update(req.body);
    res.json(supplier);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/suppliers/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await Supplier.destroy({ where: { id: req.params.id } });
    if (!deleted) return res.status(404).json({ message: 'Supplier not found.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get('/api/parts', requireAuth, async (_req, res, next) => {
  try {
    res.json(await SparePart.findAll({ include: Supplier, order: [['PartName', 'ASC']] }));
  } catch (error) {
    next(error);
  }
});

app.post('/api/parts', requireAuth, async (req, res, next) => {
  try {
    const { PartName, UnitPrice, QuantityInStock = 0, SupplierId } = req.body;
    if (!required(PartName) || !required(UnitPrice) || !required(SupplierId)) {
      return res.status(400).json({ message: 'Part name, unit price, and supplier are required.' });
    }
    const part = await SparePart.create({ PartName, UnitPrice, QuantityInStock, SupplierId });
    res.status(201).json(await SparePart.findByPk(part.id, { include: Supplier }));
  } catch (error) {
    next(error);
  }
});

app.put('/api/parts/:id', requireAuth, async (req, res, next) => {
  try {
    const part = await SparePart.findByPk(req.params.id);
    if (!part) return res.status(404).json({ message: 'Spare part not found.' });
    await part.update(req.body);
    res.json(await SparePart.findByPk(part.id, { include: Supplier }));
  } catch (error) {
    next(error);
  }
});

app.delete('/api/parts/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await SparePart.destroy({ where: { id: req.params.id } });
    if (!deleted) return res.status(404).json({ message: 'Spare part not found.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.post('/api/stock-in', requireAuth, async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { SparePartId, StockInDate, QuantityReceived } = req.body;
    const part = await SparePart.findByPk(SparePartId, { transaction });
    if (!part) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Spare part not found.' });
    }
    const stockIn = await StockIn.create({ SparePartId, StockInDate, QuantityReceived }, { transaction });
    await part.increment('QuantityInStock', { by: Number(QuantityReceived), transaction });
    await transaction.commit();
    res.status(201).json(stockIn);
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

app.post('/api/stock-out', requireAuth, async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { SparePartId, StockOutDate, QuantityIssued } = req.body;
    const part = await SparePart.findByPk(SparePartId, { transaction });
    if (!part) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Spare part not found.' });
    }
    if (part.QuantityInStock < Number(QuantityIssued)) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Cannot issue more than the available stock.' });
    }
    const stockOut = await StockOut.create({ SparePartId, StockOutDate, QuantityIssued }, { transaction });
    await part.decrement('QuantityInStock', { by: Number(QuantityIssued), transaction });
    await transaction.commit();
    res.status(201).json(stockOut);
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

app.get('/api/reports/current-stock', requireAuth, async (_req, res, next) => {
  try {
    res.json(await SparePart.findAll({ include: Supplier, order: [['PartName', 'ASC']] }));
  } catch (error) {
    next(error);
  }
});

app.get('/api/reports/low-stock', requireAuth, async (_req, res, next) => {
  try {
    res.json(
      await SparePart.findAll({
        where: { QuantityInStock: { [Op.lte]: LOW_STOCK_THRESHOLD } },
        include: Supplier,
        order: [['QuantityInStock', 'ASC']]
      })
    );
  } catch (error) {
    next(error);
  }
});

app.get('/api/reports/movement', requireAuth, async (_req, res, next) => {
  try {
    const [stockIn, stockOut] = await Promise.all([
      StockIn.findAll({ include: SparePart }),
      StockOut.findAll({ include: SparePart })
    ]);

    const rows = [
      ...stockIn.map((row) => ({
        id: `in-${row.id}`,
        date: row.StockInDate,
        type: 'Stock In',
        part: row.SparePart?.PartName,
        quantity: row.QuantityReceived
      })),
      ...stockOut.map((row) => ({
        id: `out-${row.id}`,
        date: row.StockOutDate,
        type: 'Stock Out',
        part: row.SparePart?.PartName,
        quantity: row.QuantityIssued
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

await initDatabase();
await sessionStore.sync();

app.listen(PORT, () => {
  console.log(`TransitPro SPIMS API running on http://localhost:${PORT}`);
});
