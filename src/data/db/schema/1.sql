CREATE TABLE categories (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL
);
CREATE TABLE expenses (
  id TEXT NOT NULL PRIMARY KEY,
  amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
  categoryId TEXT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  dateMillis INTEGER NOT NULL CHECK (typeof(dateMillis) = 'integer')
);
CREATE INDEX index_expenses_categoryId ON expenses (categoryId);
CREATE INDEX index_expenses_dateMillis ON expenses (dateMillis);
