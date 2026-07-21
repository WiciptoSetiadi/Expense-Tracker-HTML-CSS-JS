/**
 * ========================================================
 * Expense Tracker App — main.js
 * ========================================================
 * Tulis seluruh kode JavaScript kamu di sini.
 */

let transactions = [];
let editingId = null;

const STORAGE_KEY = 'expense-tracker-transactions';

function generateId() {
  return +new Date();
}

function formatCurrency(amount) {
  return 'Rp' + Number(amount).toLocaleString('id-ID');
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTypeLabel(type) {
  return type === 'income' ? 'Pemasukan' : 'Pengeluaran';
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      transactions = JSON.parse(raw);
    } catch (e) {
      transactions = [];
    }
  }
}

function dispatchUpdate() {
  document.dispatchEvent(new Event('transaction:updated'));
}

function updateDashboard() {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = income - expense;

  const balanceEl = document.querySelector('.tracker-summary__balance-amount');
  const incomeEl = document.querySelector('.tracker-summary__stat-amount--income');
  const expenseEl = document.querySelector('.tracker-summary__stat-amount--expense');

  if (balanceEl) balanceEl.textContent = formatCurrency(balance);
  if (incomeEl) incomeEl.textContent = formatCurrency(income);
  if (expenseEl) expenseEl.textContent = formatCurrency(expense);
}

function createTransactionCard(transaction) {
  const item = document.createElement('div');
  item.setAttribute('data-testid', 'transactionItem');

  const title = document.createElement('h3');
  title.setAttribute('data-testid', 'transactionItemTitle');
  title.textContent = transaction.title;

  const amount = document.createElement('p');
  amount.setAttribute('data-testid', 'transactionItemAmount');
  amount.textContent = 'Nominal: ' + formatCurrency(transaction.amount);

  const date = document.createElement('p');
  date.setAttribute('data-testid', 'transactionItemDate');
  date.textContent = 'Tanggal: ' + formatDate(transaction.date);

  const type = document.createElement('p');
  type.setAttribute('data-testid', 'transactionItemType');
  type.textContent = 'Tipe: ' + getTypeLabel(transaction.type);

  const actions = document.createElement('div');

  const editBtn = document.createElement('button');
  editBtn.setAttribute('data-testid', 'transactionItemEditButton');
  editBtn.className = 'tracker-transaction-item__btn tracker-transaction-item__btn--edit';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => {
    const tx = transactions.find(t => t.id === transaction.id);
    if (tx) {
      fillForm(tx);
    }
  });

  const editTypeBtn = document.createElement('button');
  editTypeBtn.setAttribute('data-testid', 'transactionItemEditTypeButton');
  editTypeBtn.className = 'tracker-transaction-item__btn tracker-transaction-item__btn--switch';
  editTypeBtn.textContent = 'Ubah Tipe';
  editTypeBtn.addEventListener('click', () => {
    const tx = transactions.find(t => t.id === transaction.id);
    if (tx) {
      tx.type = tx.type === 'income' ? 'expense' : 'income';
      saveToStorage();
      dispatchUpdate();
    }
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.setAttribute('data-testid', 'transactionItemDeleteButton');
  deleteBtn.className = 'tracker-transaction-item__btn tracker-transaction-item__btn--delete';
  deleteBtn.textContent = 'Hapus';
  deleteBtn.addEventListener('click', () => {
    transactions = transactions.filter(t => t.id !== transaction.id);
    saveToStorage();
    dispatchUpdate();
  });

  actions.appendChild(editBtn);
  actions.appendChild(editTypeBtn);
  actions.appendChild(deleteBtn);

  item.appendChild(title);
  item.appendChild(amount);
  item.appendChild(date);
  item.appendChild(type);
  item.appendChild(actions);

  return item;
}

function renderTransactions(filterText) {
  const incomeList = document.getElementById('incomeList');
  const expenseList = document.getElementById('expenseList');

  if (!incomeList || !expenseList) return;

  incomeList.innerHTML = '';
  expenseList.innerHTML = '';

  let filtered = transactions;
  if (filterText && String(filterText).trim() !== '') {
    const keyword = String(filterText).trim().toLowerCase();
    filtered = transactions.filter(t => t.title.toLowerCase().includes(keyword));
  }

  filtered.forEach(transaction => {
    const card = createTransactionCard(transaction);
    if (transaction.type === 'income') {
      incomeList.appendChild(card);
    } else {
      expenseList.appendChild(card);
    }
  });
}

function resetForm() {
  const form = document.getElementById('transactionForm');
  if (!form) return;
  form.reset();
  editingId = null;

  const submitBtn = form.querySelector('[data-testid="transactionFormSubmitButton"]');
  if (submitBtn) {
    submitBtn.textContent = 'Simpan';
  }
}

function fillForm(transaction) {
  const titleInput = document.getElementById('transactionFormTitleInput');
  const amountInput = document.getElementById('transactionFormAmountInput');
  const dateInput = document.getElementById('transactionFormDateInput');
  const typeSelect = document.getElementById('transactionFormTypeSelect');
  const submitBtn = document.querySelector('[data-testid="transactionFormSubmitButton"]');

  if (titleInput) titleInput.value = transaction.title;
  if (amountInput) amountInput.value = transaction.amount;
  if (dateInput) dateInput.value = transaction.date;
  if (typeSelect) typeSelect.value = transaction.type;
  if (submitBtn) submitBtn.textContent = 'Perbarui';

  editingId = transaction.id;
}

function handleFormSubmit(e) {
  e.preventDefault();

  const titleInput = document.getElementById('transactionFormTitleInput');
  const amountInput = document.getElementById('transactionFormAmountInput');
  const dateInput = document.getElementById('transactionFormDateInput');
  const typeSelect = document.getElementById('transactionFormTypeSelect');

  const title = titleInput ? titleInput.value.trim() : '';
  const amount = amountInput ? Number(amountInput.value) : 0;
  const date = dateInput ? dateInput.value : '';
  const type = typeSelect ? typeSelect.value : 'expense';

  if (title === '') {
    alert('Judul transaksi tidak boleh kosong.');
    return;
  }

  if (isNaN(amount) || amount < 1) {
    alert('Nominal harus berupa angka dan minimal 1.');
    return;
  }

  if (editingId) {
    const tx = transactions.find(t => t.id === editingId);
    if (tx) {
      tx.title = title;
      tx.amount = amount;
      tx.date = date;
      tx.type = type;
    }
    editingId = null;
  } else {
    const newTransaction = {
      id: generateId(),
      title: title,
      amount: amount,
      date: date,
      type: type
    };
    transactions.push(newTransaction);
  }

  saveToStorage();
  dispatchUpdate();
  resetForm();
}

function handleSearchInput(e) {
  const keyword = e.target.value;
  renderTransactions(keyword);
}

function init() {
  loadFromStorage();

  const form = document.getElementById('transactionForm');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }

  const searchInput = document.getElementById('searchTransactionFormTitleInput');
  if (searchInput) {
    searchInput.addEventListener('input', handleSearchInput);
  }

  document.addEventListener('transaction:updated', () => {
    const searchInput = document.getElementById('searchTransactionFormTitleInput');
    const keyword = searchInput ? searchInput.value : '';
    renderTransactions(keyword);
    updateDashboard();
  });

  dispatchUpdate();
  resetForm();
}

init();
