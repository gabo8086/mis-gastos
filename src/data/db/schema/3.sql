CREATE TABLE categories (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE expenses (
  id TEXT NOT NULL PRIMARY KEY,
  amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
  description TEXT NOT NULL,
  dateMillis INTEGER NOT NULL CHECK (typeof(dateMillis) = 'integer')
);
CREATE INDEX index_expenses_dateMillis ON expenses (dateMillis);
CREATE TABLE expense_categories (
  expenseId TEXT NOT NULL REFERENCES expenses (id) ON DELETE CASCADE,
  categoryId TEXT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  PRIMARY KEY (expenseId, categoryId)
);
CREATE INDEX index_expense_categories_categoryId ON expense_categories (categoryId);
CREATE TABLE sinpe_detections (
  receipt TEXT NOT NULL PRIMARY KEY,
  amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
  recipient TEXT NOT NULL,
  phone TEXT,
  reason TEXT,
  dateMillis INTEGER NOT NULL CHECK (typeof(dateMillis) = 'integer'),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'added', 'dismissed')),
  expenseId TEXT REFERENCES expenses (id) ON DELETE SET NULL
);
CREATE INDEX index_sinpe_detections_status ON sinpe_detections (status, dateMillis);
CREATE INDEX index_sinpe_detections_expenseId ON sinpe_detections (expenseId);
