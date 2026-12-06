import * as SQLite from 'expo-sqlite';

let dbInstance = null;

export const getDatabase = async () => {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('kirayahub.db');
  await dbInstance.execAsync('PRAGMA journal_mode = WAL;');
  await initDatabase(dbInstance);
  return dbInstance;
};

const initDatabase = async (db) => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS properties (
      property_id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT DEFAULT 'House',
      address TEXT,
      rent_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'Vacant',
      description TEXT,
      image_uri TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tenants (
      tenant_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cnic TEXT,
      phone TEXT,
      emergency_contact TEXT,
      occupation TEXT,
      address TEXT,
      property_id INTEGER,
      rent_amount REAL DEFAULT 0,
      security_deposit REAL DEFAULT 0,
      move_in_date TEXT,
      move_out_date TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rent_payments (
      rent_id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER,
      tenant_id INTEGER,
      month TEXT,
      amount REAL DEFAULT 0,
      status TEXT DEFAULT 'Unpaid',
      payment_date TEXT,
      payment_method TEXT,
      remarks TEXT
    );

    CREATE TABLE IF NOT EXISTS electricity_bills (
      bill_id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER,
      month TEXT,
      units INTEGER DEFAULT 0,
      amount REAL DEFAULT 0,
      due_date TEXT,
      status TEXT DEFAULT 'Unpaid',
      bill_image_uri TEXT
    );

    CREATE TABLE IF NOT EXISTS gas_bills (
      bill_id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER,
      month TEXT,
      amount REAL DEFAULT 0,
      due_date TEXT,
      status TEXT DEFAULT 'Unpaid',
      bill_image_uri TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      expense_id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER,
      title TEXT,
      category TEXT DEFAULT 'Maintenance',
      amount REAL DEFAULT 0,
      date TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS events (
      event_id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      date TEXT,
      description TEXT,
      type TEXT DEFAULT 'General',
      property_id INTEGER
    );
  `);

  await seedDemoData(db);
  await runMigrations(db);
};

const runMigrations = async (db) => {
  // Safely add bill_image_uri column if it doesn't exist yet (for users upgrading from older version)
  try {
    await db.execAsync(`ALTER TABLE electricity_bills ADD COLUMN bill_image_uri TEXT;`);
  } catch (e) { /* column already exists, ignore */ }
  try {
    await db.execAsync(`ALTER TABLE gas_bills ADD COLUMN bill_image_uri TEXT;`);
  } catch (e) { /* column already exists, ignore */ }
};

const seedDemoData = async (db) => {
  const row = await db.getFirstAsync('SELECT COUNT(*) as count FROM properties');
  if (row.count > 0) return;

  await db.runAsync(`INSERT INTO properties (title,type,address,rent_amount,status,description) VALUES (?,?,?,?,?,?)`,
    ['House #15','House','F-10, Islamabad',30000,'Occupied','Double storey house with parking']);
  await db.runAsync(`INSERT INTO properties (title,type,address,rent_amount,status,description) VALUES (?,?,?,?,?,?)`,
    ['Shop 12','Shop','Blue Area, Islamabad',45000,'Occupied','Commercial shop ground floor']);
  await db.runAsync(`INSERT INTO properties (title,type,address,rent_amount,status,description) VALUES (?,?,?,?,?,?)`,
    ['House #7','House','G-9/4, Islamabad',25000,'Vacant','Single storey house']);

  await db.runAsync(`INSERT INTO tenants (name,cnic,phone,emergency_contact,occupation,property_id,rent_amount,security_deposit,move_in_date) VALUES (?,?,?,?,?,?,?,?,?)`,
    ['Ali Ahmed','42101-1234567-1','0300-1234567','0311-9876543','Engineer',1,30000,60000,'2024-01-01']);
  await db.runAsync(`INSERT INTO tenants (name,cnic,phone,emergency_contact,occupation,property_id,rent_amount,security_deposit,move_in_date) VALUES (?,?,?,?,?,?,?,?,?)`,
    ['Ahmed Khan','35202-7654321-3','0321-9876543','0333-1112223','Shopkeeper',2,45000,90000,'2023-03-01']);

  const months  = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06'];
  const statuses = ['Paid','Paid','Unpaid','Paid','Paid','Partial'];
  for (let i = 0; i < months.length; i++) {
    await db.runAsync(`INSERT INTO rent_payments (property_id,tenant_id,month,amount,status,payment_date) VALUES (?,?,?,?,?,?)`,
      [1,1,months[i],30000,statuses[i],statuses[i]==='Paid'?`${months[i]}-05`:null]);
    await db.runAsync(`INSERT INTO rent_payments (property_id,tenant_id,month,amount,status,payment_date) VALUES (?,?,?,?,?,?)`,
      [2,2,months[i],45000,i<5?'Paid':'Unpaid',i<5?`${months[i]}-03`:null]);
  }

  const eBills = [
    [1,'2026-04',320,7200,'2026-04-20','Paid'],[1,'2026-05',380,8500,'2026-05-20','Paid'],
    [1,'2026-06',410,9100,'2026-06-20','Unpaid'],[2,'2026-04',280,6300,'2026-04-20','Paid'],
    [2,'2026-05',300,6800,'2026-05-20','Paid'],[2,'2026-06',320,7200,'2026-06-20','Unpaid'],
  ];
  for (const b of eBills)
    await db.runAsync(`INSERT INTO electricity_bills (property_id,month,units,amount,due_date,status) VALUES (?,?,?,?,?,?)`, b);

  const gBills = [
    [1,'2026-04',2100,'2026-04-25','Paid'],[1,'2026-05',1800,'2026-05-25','Paid'],
    [1,'2026-06',2400,'2026-06-25','Unpaid'],[2,'2026-04',1500,'2026-04-25','Paid'],
    [2,'2026-05',1600,'2026-05-25','Paid'],[2,'2026-06',1900,'2026-06-25','Unpaid'],
  ];
  for (const b of gBills)
    await db.runAsync(`INSERT INTO gas_bills (property_id,month,amount,due_date,status) VALUES (?,?,?,?,?)`, b);

  const evts = [
    ['Collect Rent','2026-06-15','Monthly rent collection','Rent',1],
    ['Electricity Bill Due','2026-06-20','Pay electricity bill','Bill',2],
    ['Gas Bill Due','2026-06-25','Pay gas bill','Bill',1],
    ['Contract Renewal','2026-06-30','Renew tenancy contract','Contract',3],
  ];
  for (const e of evts)
    await db.runAsync(`INSERT INTO events (title,date,description,type,property_id) VALUES (?,?,?,?,?)`, e);

  const exps = [
    [1,'Painter','Maintenance',15000,'2026-05-10'],
    [1,'Plumber','Maintenance',4000,'2026-05-20'],
    [2,'Electrician','Maintenance',2500,'2026-06-01'],
  ];
  for (const e of exps)
    await db.runAsync(`INSERT INTO expenses (property_id,title,category,amount,date) VALUES (?,?,?,?,?)`, e);
};

// ─── PROPERTIES ────────────────────────────────────────────────
export const getAllProperties = async () => {
  const db = await getDatabase();
  return await db.getAllAsync(`
    SELECT p.*,
      (SELECT name FROM tenants WHERE property_id=p.property_id LIMIT 1) as tenant_name,
      (SELECT COUNT(*) FROM rent_payments WHERE property_id=p.property_id AND status='Unpaid') as unpaid_rents
    FROM properties p ORDER BY p.created_at DESC`);
};
export const getPropertyById = async (id) => {
  const db = await getDatabase();
  return await db.getFirstAsync('SELECT * FROM properties WHERE property_id=?',[id]);
};
export const addProperty = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO properties (title,type,address,rent_amount,status,description,image_uri) VALUES (?,?,?,?,?,?,?)`,
    [data.title,data.type,data.address,data.rent_amount,data.status||'Vacant',data.description,data.image_uri]);
};
export const updateProperty = async (id,data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `UPDATE properties SET title=?,type=?,address=?,rent_amount=?,status=?,description=?,image_uri=? WHERE property_id=?`,
    [data.title,data.type,data.address,data.rent_amount,data.status,data.description,data.image_uri,id]);
};
export const deleteProperty = async (id) => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM rent_payments WHERE property_id=?',[id]);
  await db.runAsync('DELETE FROM electricity_bills WHERE property_id=?',[id]);
  await db.runAsync('DELETE FROM gas_bills WHERE property_id=?',[id]);
  await db.runAsync('DELETE FROM expenses WHERE property_id=?',[id]);
  await db.runAsync('DELETE FROM events WHERE property_id=?',[id]);
  await db.runAsync('UPDATE tenants SET property_id=NULL WHERE property_id=?',[id]);
  return await db.runAsync('DELETE FROM properties WHERE property_id=?',[id]);
};

// ─── TENANTS ───────────────────────────────────────────────────
export const getAllTenants = async () => {
  const db = await getDatabase();
  return await db.getAllAsync(`
    SELECT t.*, p.title as property_title, p.address as property_address
    FROM tenants t LEFT JOIN properties p ON t.property_id=p.property_id
    ORDER BY t.created_at DESC`);
};
export const getTenantByProperty = async (propertyId) => {
  const db = await getDatabase();
  return await db.getFirstAsync('SELECT * FROM tenants WHERE property_id=?',[propertyId]);
};
export const addTenant = async (data) => {
  const db = await getDatabase();
  const res = await db.runAsync(
    `INSERT INTO tenants (name,cnic,phone,emergency_contact,occupation,address,property_id,rent_amount,security_deposit,move_in_date,move_out_date) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [data.name,data.cnic,data.phone,data.emergency_contact,data.occupation,data.address,data.property_id,data.rent_amount,data.security_deposit,data.move_in_date,data.move_out_date]);
  if (data.property_id)
    await db.runAsync('UPDATE properties SET status=? WHERE property_id=?',['Occupied',data.property_id]);
  return res;
};
export const updateTenant = async (id,data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `UPDATE tenants SET name=?,cnic=?,phone=?,emergency_contact=?,occupation=?,address=?,property_id=?,rent_amount=?,security_deposit=?,move_in_date=?,move_out_date=? WHERE tenant_id=?`,
    [data.name,data.cnic,data.phone,data.emergency_contact,data.occupation,data.address,data.property_id,data.rent_amount,data.security_deposit,data.move_in_date,data.move_out_date,id]);
};
export const deleteTenant = async (id,propertyId) => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM tenants WHERE tenant_id=?',[id]);
  if (propertyId)
    await db.runAsync('UPDATE properties SET status=? WHERE property_id=?',['Vacant',propertyId]);
};

// ─── RENT ──────────────────────────────────────────────────────
export const getRentByProperty = async (propertyId) => {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM rent_payments WHERE property_id=? ORDER BY month DESC',[propertyId]);
};
export const addRentPayment = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO rent_payments (property_id,tenant_id,month,amount,status,payment_date,payment_method,remarks) VALUES (?,?,?,?,?,?,?,?)`,
    [data.property_id,data.tenant_id,data.month,data.amount,data.status,data.payment_date,data.payment_method,data.remarks]);
};
export const updateRentStatus = async (rentId,status,paymentDate) => {
  const db = await getDatabase();
  return await db.runAsync('UPDATE rent_payments SET status=?,payment_date=? WHERE rent_id=?',[status,paymentDate,rentId]);
};

// ─── ELECTRICITY ───────────────────────────────────────────────
export const getElectricityBills = async (propertyId) => {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM electricity_bills WHERE property_id=? ORDER BY month DESC',[propertyId]);
};
export const addElectricityBill = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO electricity_bills (property_id,month,units,amount,due_date,status,bill_image_uri) VALUES (?,?,?,?,?,?,?)`,
    [data.property_id,data.month,data.units,data.amount,data.due_date,data.status||'Unpaid',data.bill_image_uri||null]);
};
export const updateElectricityBillImage = async (billId,uri) => {
  const db = await getDatabase();
  return await db.runAsync('UPDATE electricity_bills SET bill_image_uri=? WHERE bill_id=?',[uri,billId]);
};
export const updateElectricityBillStatus = async (billId,status) => {
  const db = await getDatabase();
  return await db.runAsync('UPDATE electricity_bills SET status=? WHERE bill_id=?',[status,billId]);
};

// ─── GAS ───────────────────────────────────────────────────────
export const getGasBills = async (propertyId) => {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM gas_bills WHERE property_id=? ORDER BY month DESC',[propertyId]);
};
export const addGasBill = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO gas_bills (property_id,month,amount,due_date,status,bill_image_uri) VALUES (?,?,?,?,?,?)`,
    [data.property_id,data.month,data.amount,data.due_date,data.status||'Unpaid',data.bill_image_uri||null]);
};
export const updateGasBillImage = async (billId,uri) => {
  const db = await getDatabase();
  return await db.runAsync('UPDATE gas_bills SET bill_image_uri=? WHERE bill_id=?',[uri,billId]);
};
export const updateGasBillStatus = async (billId,status) => {
  const db = await getDatabase();
  return await db.runAsync('UPDATE gas_bills SET status=? WHERE bill_id=?',[status,billId]);
};

// ─── EXPENSES ──────────────────────────────────────────────────
export const getExpenses = async (propertyId) => {
  const db = await getDatabase();
  if (propertyId)
    return await db.getAllAsync('SELECT * FROM expenses WHERE property_id=? ORDER BY date DESC',[propertyId]);
  return await db.getAllAsync(`
    SELECT e.*, p.title as property_title FROM expenses e
    LEFT JOIN properties p ON e.property_id=p.property_id ORDER BY e.date DESC`);
};
export const addExpense = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO expenses (property_id,title,category,amount,date,notes) VALUES (?,?,?,?,?,?)`,
    [data.property_id,data.title,data.category,data.amount,data.date,data.notes]);
};

// ─── EVENTS ────────────────────────────────────────────────────
export const getAllEvents = async () => {
  const db = await getDatabase();
  return await db.getAllAsync(`
    SELECT e.*, p.title as property_title FROM events e
    LEFT JOIN properties p ON e.property_id=p.property_id ORDER BY e.date ASC`);
};
export const addEvent = async (data) => {
  const db = await getDatabase();
  return await db.runAsync(
    `INSERT INTO events (title,date,description,type,property_id) VALUES (?,?,?,?,?)`,
    [data.title,data.date,data.description,data.type,data.property_id]);
};
export const deleteEvent = async (id) => {
  const db = await getDatabase();
  return await db.runAsync('DELETE FROM events WHERE event_id=?',[id]);
};

// ─── DASHBOARD ─────────────────────────────────────────────────
export const getDashboardStats = async () => {
  const db = await getDatabase();
  const currentMonth = new Date().toISOString().slice(0,7);
  const [total,occ,vac,income,pendRent,pendBills,upEvts,rentDue,billsDue,monthExp] = await Promise.all([
    db.getFirstAsync('SELECT COUNT(*) as c FROM properties'),
    db.getFirstAsync("SELECT COUNT(*) as c FROM properties WHERE status='Occupied'"),
    db.getFirstAsync("SELECT COUNT(*) as c FROM properties WHERE status='Vacant'"),
    db.getFirstAsync("SELECT COALESCE(SUM(amount),0) as t FROM rent_payments WHERE month=? AND status='Paid'",[currentMonth]),
    db.getFirstAsync("SELECT COALESCE(SUM(amount),0) as t FROM rent_payments WHERE status IN ('Unpaid','Partial')"),
    db.getFirstAsync(`SELECT (SELECT COALESCE(SUM(amount),0) FROM electricity_bills WHERE status='Unpaid')+(SELECT COALESCE(SUM(amount),0) FROM gas_bills WHERE status='Unpaid') as t`),
    db.getFirstAsync("SELECT COUNT(*) as c FROM events WHERE date>=date('now')"),
    db.getFirstAsync("SELECT COUNT(*) as c FROM rent_payments WHERE status IN ('Unpaid','Partial')"),
    db.getFirstAsync(`SELECT (SELECT COUNT(*) FROM electricity_bills WHERE status='Unpaid')+(SELECT COUNT(*) FROM gas_bills WHERE status='Unpaid') as c`),
    db.getFirstAsync("SELECT COALESCE(SUM(amount),0) as t FROM expenses WHERE strftime('%Y-%m',date)=?",[currentMonth]),
  ]);
  return {
    totalProperties:total.c, occupied:occ.c, vacant:vac.c,
    monthlyIncome:income.t, pendingRent:pendRent.t, pendingBills:pendBills.t,
    upcomingEvents:upEvts.c, rentDue:rentDue.c, billsDue:billsDue.c,
    monthlyExpenses:monthExp.t,
  };
};

export const getMonthlyIncomeChart = async () => {
  const db = await getDatabase();
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth()-i);
    const m = d.toISOString().slice(0,7);
    const [income,expense] = await Promise.all([
      db.getFirstAsync("SELECT COALESCE(SUM(amount),0) as t FROM rent_payments WHERE month=? AND status='Paid'",[m]),
      db.getFirstAsync("SELECT COALESCE(SUM(amount),0) as t FROM expenses WHERE strftime('%Y-%m',date)=?",[m]),
    ]);
    result.push({ month: m.slice(5), income: income.t, expense: expense.t });
  }
  return result;
};
