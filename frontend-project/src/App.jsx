import React, { useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  CalendarDays,
  ClipboardList,
  LogOut,
  PackagePlus,
  Plus,
  Printer,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
  Users
} from 'lucide-react';
import { api, getMessage } from './lib/api.js';

const emptySupplier = { SupplierName: '', Phone: '' };
const emptyPart = { PartName: '', UnitPrice: '', QuantityInStock: '', SupplierId: '' };
const today = new Date().toISOString().slice(0, 10);

function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      onAuthed(data.user);
    } catch (error) {
      setMessage(getMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950">
      <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
        <section className="flex items-center bg-[radial-gradient(circle_at_top_left,_rgba(22,149,111,0.28),_transparent_32%),linear-gradient(135deg,_#0f172a_0%,_#17202a_48%,_#0d5f4a_100%)] px-6 py-12 text-white sm:px-10 lg:px-16">
          <div className="max-w-2xl">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-sm text-emerald-100">
              <ShieldCheck size={16} /> Session-based inventory control
            </div>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">TransitPro Spare Parts Inventory</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-200">
              Manage suppliers, stock receipts, issued parts, and low-stock reports for Kigali bus maintenance operations.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center bg-slate-100 px-6 py-12">
          <form onSubmit={submit} className="panel w-full max-w-md p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-700">TransitPro SPIMS</p>
                <h2 className="text-2xl font-bold">{mode === 'login' ? 'Sign in' : 'Register account'}</h2>
              </div>
              {mode === 'login' ? <ShoppingBag className="text-brand-600" /> : <UserPlus className="text-brand-600" />}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  required
                  autoComplete="username"
                />
              </div>
              <div>
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            </div>

            {message && <p className="mt-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</p>}

            <button className="btn btn-primary mt-6 w-full" disabled={busy}>
              {mode === 'login' ? <ShieldCheck size={18} /> : <UserPlus size={18} />}
              {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
            </button>

            <button
              type="button"
              className="mt-4 w-full text-sm font-semibold text-brand-700 hover:text-brand-600"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setMessage('');
              }}
            >
              {mode === 'login' ? 'Need an account? Register' : 'Already registered? Login'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-bold">{value}</p>
        </div>
        <div className="rounded-md bg-brand-50 p-3 text-brand-700">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function DataTable({ columns, rows, empty = 'No records yet.' }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="table-head">
            <tr>{columns.map((column) => <th key={column.key} className="px-4 py-3">{column.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-sm">
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-5 text-center text-slate-500" colSpan={columns.length}>{empty}</td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 text-slate-700">
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RowActions({ onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn btn-secondary px-3 py-1.5" onClick={onEdit}>Edit</button>
      <button type="button" className="btn btn-danger px-3 py-1.5" onClick={onDelete}>Delete</button>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label>{label}</label>
      {children}
    </div>
  );
}

function Dashboard({ user, onLogout }) {
  const [suppliers, setSuppliers] = useState([]);
  const [parts, setParts] = useState([]);
  const [movement, setMovement] = useState([]);
  const [supplierForm, setSupplierForm] = useState(emptySupplier);
  const [partForm, setPartForm] = useState(emptyPart);
  const [stockIn, setStockIn] = useState({ SparePartId: '', StockInDate: today, QuantityReceived: '' });
  const [stockOut, setStockOut] = useState({ SparePartId: '', StockOutDate: today, QuantityIssued: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState('suppliers');
  const [dailyReportDate, setDailyReportDate] = useState(today);
  const [generatedDailyDate, setGeneratedDailyDate] = useState('');

  const lowStock = useMemo(() => parts.filter((part) => Number(part.QuantityInStock) <= 10), [parts]);
  const stockValue = useMemo(
    () => parts.reduce((sum, part) => sum + Number(part.QuantityInStock) * Number(part.UnitPrice), 0),
    [parts]
  );
  const dailyReportRows = useMemo(
    () => movement.filter((row) => row.date === generatedDailyDate),
    [movement, generatedDailyDate]
  );
  const dailyStockIn = useMemo(
    () => dailyReportRows.filter((row) => row.type === 'Stock In').reduce((sum, row) => sum + Number(row.quantity), 0),
    [dailyReportRows]
  );
  const dailyStockOut = useMemo(
    () => dailyReportRows.filter((row) => row.type === 'Stock Out').reduce((sum, row) => sum + Number(row.quantity), 0),
    [dailyReportRows]
  );

  async function loadData() {
    const [supplierResult, partResult, movementResult] = await Promise.all([
      api.get('/suppliers'),
      api.get('/parts'),
      api.get('/reports/movement')
    ]);
    setSuppliers(supplierResult.data);
    setParts(partResult.data);
    setMovement(movementResult.data);
  }

  useEffect(() => {
    loadData().catch((error) => setMessage(getMessage(error)));
  }, []);

  async function submit(action, successMessage) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      await loadData();
      setMessage(successMessage);
    } catch (error) {
      setMessage(getMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await api.post('/auth/logout');
    window.history.replaceState(null, '', '/');
    onLogout();
  }

  async function editSupplier(supplier) {
    const SupplierName = window.prompt('Supplier name', supplier.SupplierName);
    if (!SupplierName) return;
    const Phone = window.prompt('Phone', supplier.Phone);
    if (!Phone) return;
    await submit(() => api.put(`/suppliers/${supplier.id}`, { SupplierName, Phone }), 'Supplier updated.');
  }

  async function deleteSupplier(supplier) {
    if (!window.confirm(`Delete supplier "${supplier.SupplierName}"?`)) return;
    await submit(() => api.delete(`/suppliers/${supplier.id}`), 'Supplier deleted.');
  }

  async function editPart(part) {
    const PartName = window.prompt('Part name', part.PartName);
    if (!PartName) return;
    const UnitPrice = window.prompt('Unit price', part.UnitPrice);
    if (!UnitPrice) return;
    const QuantityInStock = window.prompt('Quantity in stock', part.QuantityInStock);
    if (QuantityInStock === null) return;
    await submit(
      () => api.put(`/parts/${part.id}`, { PartName, UnitPrice: Number(UnitPrice), QuantityInStock: Number(QuantityInStock), SupplierId: part.SupplierId }),
      'Spare part updated.'
    );
  }

  async function deletePart(part) {
    if (!window.confirm(`Delete spare part "${part.PartName}"?`)) return;
    await submit(() => api.delete(`/parts/${part.id}`), 'Spare part deleted.');
  }

  function generateDailyReport(event) {
    event.preventDefault();
    setGeneratedDailyDate(dailyReportDate);
    setMessage(`Daily report generated for ${dailyReportDate}.`);
  }

  function printDailyReport() {
    if (!generatedDailyDate) {
      setMessage('Generate a daily report before printing.');
      return;
    }
    window.print();
  }

  const tabs = [
    { id: 'suppliers', label: 'Supplier', icon: Users },
    { id: 'parts', label: 'Spare Parts', icon: Boxes },
    { id: 'stockIn', label: 'Stock In', icon: RefreshCcw },
    { id: 'stockOut', label: 'Stock Out', icon: ClipboardList },
    { id: 'reports', label: 'Report', icon: ShoppingBag }
  ];

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold text-brand-700">TransitPro Rwanda Ltd</p>
            <h1 className="text-xl font-bold text-ink">Spare Parts Inventory Management</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 sm:inline">
              {user.username}
            </span>
            <button className="btn btn-secondary" onClick={logout}>
              <LogOut size={17} /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="grid gap-4 md:grid-cols-4">
          <Stat label="Suppliers" value={suppliers.length} icon={Users} />
          <Stat label="Spare Parts" value={parts.length} icon={Boxes} />
          <Stat label="Low Stock" value={lowStock.length} icon={ClipboardList} />
          <Stat label="Stock Value" value={`RWF ${stockValue.toLocaleString()}`} icon={ShoppingBag} />
        </section>

        {message && <div className="rounded-md border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">{message}</div>}

        <nav className="panel overflow-x-auto p-2">
          <div className="flex min-w-max gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn px-4 py-2 ${active ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                >
                  <Icon size={17} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {activeTab === 'suppliers' && (
          <form
            className="panel p-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit(async () => {
                await api.post('/suppliers', supplierForm);
                setSupplierForm(emptySupplier);
              }, 'Supplier saved.');
            }}
          >
            <div className="mb-4 flex items-center gap-2">
              <Users className="text-brand-600" size={20} />
              <h2 className="text-lg font-bold">Suppliers</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Supplier name">
                <input value={supplierForm.SupplierName} onChange={(event) => setSupplierForm({ ...supplierForm, SupplierName: event.target.value })} required />
              </Field>
              <Field label="Phone">
                <input value={supplierForm.Phone} onChange={(event) => setSupplierForm({ ...supplierForm, Phone: event.target.value })} required />
              </Field>
            </div>
            <button className="btn btn-primary mt-4" disabled={busy}>
              <Plus size={17} /> Add supplier
            </button>
            <div className="mt-5">
              <DataTable
                columns={[
                  { key: 'SupplierName', label: 'Supplier' },
                  { key: 'Phone', label: 'Phone' },
                  {
                    key: 'actions',
                    label: 'Actions',
                    render: (row) => <RowActions onEdit={() => editSupplier(row)} onDelete={() => deleteSupplier(row)} />
                  }
                ]}
                rows={suppliers}
              />
            </div>
          </form>
        )}

        {activeTab === 'parts' && (
          <form
            className="panel p-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit(async () => {
                await api.post('/parts', { ...partForm, UnitPrice: Number(partForm.UnitPrice), QuantityInStock: Number(partForm.QuantityInStock || 0) });
                setPartForm(emptyPart);
              }, 'Spare part saved.');
            }}
          >
            <div className="mb-4 flex items-center gap-2">
              <Boxes className="text-brand-600" size={20} />
              <h2 className="text-lg font-bold">Spare Parts</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Part name">
                <input value={partForm.PartName} onChange={(event) => setPartForm({ ...partForm, PartName: event.target.value })} required />
              </Field>
              <Field label="Supplier">
                <select value={partForm.SupplierId} onChange={(event) => setPartForm({ ...partForm, SupplierId: event.target.value })} required>
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.SupplierName}</option>)}
                </select>
              </Field>
              <Field label="Unit price">
                <input type="number" min="0" value={partForm.UnitPrice} onChange={(event) => setPartForm({ ...partForm, UnitPrice: event.target.value })} required />
              </Field>
              <Field label="Opening quantity">
                <input type="number" min="0" value={partForm.QuantityInStock} onChange={(event) => setPartForm({ ...partForm, QuantityInStock: event.target.value })} />
              </Field>
            </div>
            <button className="btn btn-primary mt-4" disabled={busy}>
              <PackagePlus size={17} /> Add part
            </button>
            <div className="mt-5">
              <DataTable
                columns={[
                  { key: 'PartName', label: 'Part' },
                  { key: 'Supplier', label: 'Supplier', render: (row) => row.Supplier?.SupplierName || '-' },
                  { key: 'UnitPrice', label: 'Unit Price', render: (row) => `RWF ${Number(row.UnitPrice).toLocaleString()}` },
                  { key: 'QuantityInStock', label: 'In Stock' },
                  {
                    key: 'actions',
                    label: 'Actions',
                    render: (row) => <RowActions onEdit={() => editPart(row)} onDelete={() => deletePart(row)} />
                  }
                ]}
                rows={parts}
              />
            </div>
          </form>
        )}

        {activeTab === 'stockIn' && (
          <form
            className="panel p-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit(async () => {
                await api.post('/stock-in', { ...stockIn, QuantityReceived: Number(stockIn.QuantityReceived) });
                setStockIn({ SparePartId: '', StockInDate: today, QuantityReceived: '' });
              }, 'Stock received.');
            }}
          >
            <div className="mb-4 flex items-center gap-2">
              <RefreshCcw className="text-brand-600" size={20} />
              <h2 className="text-lg font-bold">Stock In</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Part">
                <select value={stockIn.SparePartId} onChange={(event) => setStockIn({ ...stockIn, SparePartId: event.target.value })} required>
                  <option value="">Select part</option>
                  {parts.map((part) => <option key={part.id} value={part.id}>{part.PartName}</option>)}
                </select>
              </Field>
              <Field label="Date">
                <input type="date" value={stockIn.StockInDate} onChange={(event) => setStockIn({ ...stockIn, StockInDate: event.target.value })} required />
              </Field>
              <Field label="Quantity">
                <input type="number" min="1" value={stockIn.QuantityReceived} onChange={(event) => setStockIn({ ...stockIn, QuantityReceived: event.target.value })} required />
              </Field>
            </div>
            <button className="btn btn-primary mt-4" disabled={busy}>Record receipt</button>
          </form>
        )}

        {activeTab === 'stockOut' && (
          <form
            className="panel p-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit(async () => {
                await api.post('/stock-out', { ...stockOut, QuantityIssued: Number(stockOut.QuantityIssued) });
                setStockOut({ SparePartId: '', StockOutDate: today, QuantityIssued: '' });
              }, 'Stock issued.');
            }}
          >
            <div className="mb-4 flex items-center gap-2">
              <ClipboardList className="text-brand-600" size={20} />
              <h2 className="text-lg font-bold">Stock Out</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Part">
                <select value={stockOut.SparePartId} onChange={(event) => setStockOut({ ...stockOut, SparePartId: event.target.value })} required>
                  <option value="">Select part</option>
                  {parts.map((part) => <option key={part.id} value={part.id}>{part.PartName}</option>)}
                </select>
              </Field>
              <Field label="Date">
                <input type="date" value={stockOut.StockOutDate} onChange={(event) => setStockOut({ ...stockOut, StockOutDate: event.target.value })} required />
              </Field>
              <Field label="Quantity">
                <input type="number" min="1" value={stockOut.QuantityIssued} onChange={(event) => setStockOut({ ...stockOut, QuantityIssued: event.target.value })} required />
              </Field>
            </div>
            <button className="btn btn-primary mt-4" disabled={busy}>Record issue</button>
          </form>
        )}

        {activeTab === 'reports' && (
          <section className="space-y-6">
            <form className="panel no-print p-5" onSubmit={generateDailyReport}>
              <div className="mb-4 flex items-center gap-2">
                <CalendarDays className="text-brand-600" size={20} />
                <h2 className="text-lg font-bold">Generate Daily Report</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                <Field label="Report date">
                  <input
                    type="date"
                    value={dailyReportDate}
                    onChange={(event) => setDailyReportDate(event.target.value)}
                    required
                  />
                </Field>
                <button className="btn btn-primary" type="submit">
                  <ClipboardList size={17} /> Generate Daily Report
                </button>
                <button className="btn btn-secondary" type="button" onClick={printDailyReport}>
                  <Printer size={17} /> Print Report
                </button>
              </div>
            </form>

            {generatedDailyDate && (
              <div id="daily-report-print" className="panel p-5">
                <div className="mb-5 flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-semibold text-brand-700">TransitPro Rwanda Ltd</p>
                    <h2 className="text-2xl font-bold">Daily Stock Movement Report</h2>
                    <p className="mt-1 text-sm text-slate-500">Date: {generatedDailyDate}</p>
                  </div>
                  <div className="text-sm text-slate-600 sm:text-right">
                    <p>Generated by: {user.username}</p>
                    <p>Printed on: {today}</p>
                  </div>
                </div>

                <div className="mb-5 grid gap-4 sm:grid-cols-3">
                  <Stat label="Transactions" value={dailyReportRows.length} icon={ClipboardList} />
                  <Stat label="Stock In Qty" value={dailyStockIn} icon={RefreshCcw} />
                  <Stat label="Stock Out Qty" value={dailyStockOut} icon={ShoppingBag} />
                </div>

                <DataTable
                  columns={[
                    { key: 'date', label: 'Date' },
                    { key: 'type', label: 'Type' },
                    { key: 'part', label: 'Part' },
                    { key: 'quantity', label: 'Quantity' }
                  ]}
                  rows={dailyReportRows}
                  empty="No stock movement found for this date."
                />
              </div>
            )}

            <div className="grid gap-6 xl:grid-cols-3">
              <div className="panel p-5 xl:col-span-2">
                <h2 className="mb-4 text-lg font-bold">Current Stock Report</h2>
                <DataTable
                  columns={[
                    { key: 'PartName', label: 'Part' },
                    { key: 'Supplier', label: 'Supplier', render: (row) => row.Supplier?.SupplierName || '-' },
                    { key: 'UnitPrice', label: 'Unit Price', render: (row) => `RWF ${Number(row.UnitPrice).toLocaleString()}` },
                    { key: 'QuantityInStock', label: 'In Stock' }
                  ]}
                  rows={parts}
                />
              </div>

              <div className="panel p-5">
                <h2 className="mb-4 text-lg font-bold">Low Stock Report</h2>
                <DataTable
                  columns={[
                    { key: 'PartName', label: 'Part' },
                    { key: 'QuantityInStock', label: 'Qty' }
                  ]}
                  rows={lowStock}
                  empty="All parts are above threshold."
                />
              </div>
            </div>

            <div className="panel p-5">
              <h2 className="mb-4 text-lg font-bold">Stock Movement Report</h2>
              <DataTable
                columns={[
                  { key: 'date', label: 'Date' },
                  { key: 'type', label: 'Type' },
                  { key: 'part', label: 'Part' },
                  { key: 'quantity', label: 'Quantity' }
                ]}
                rows={movement}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const verifySession = () => {
      api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => setUser(null));
    };
    window.addEventListener('pageshow', verifySession);
    window.addEventListener('focus', verifySession);
    return () => {
      window.removeEventListener('pageshow', verifySession);
      window.removeEventListener('focus', verifySession);
    };
  }, []);

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-semibold text-slate-600">Loading TransitPro SPIMS...</div>;
  }

  return user ? <Dashboard user={user} onLogout={() => setUser(null)} /> : <AuthScreen onAuthed={setUser} />;
}
