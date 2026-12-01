const STORAGE_KEY = 'finance360_persistent_db_v1';
    const BACKUP_STORAGE_KEY = 'finance360_persistent_db_backup_v1';
    const IDB_NAME = 'Finance360PersistentDB';
    const IDB_STORE = 'workbook_store';
    const IDB_RECORD_KEY = 'primary_state';
    const LEGACY_STORAGE_KEYS = [
      'finledger_pro_v8_clean_slate',
      'finledger_pro_v7_uploaded_data',
      'finledger_pro_v6_clean_data',
      'finledger_pro_v5_data',
      'finledger_pro_v4_data',
      'finledger_pro_v3_data',
      'finledger_pro_v2_data',
      'finledger_pro_data'
    ];

    const DEFAULT_FX_RATES = {
      BDT: 1.0,
      USD: 126.5,
      GBP: 165.51,
      EUR: 138.75,
      SGD: 94.2,
      MYR: 28.5,
      THB: 3.72,
      IDR: 0.0079,
      NPR: 0.84,
      CNY: 18.68,
      JPY: 0.79,
      CAD: 86.98,
      INR: 1.35
    };

    const CURRENCY_SYMBOLS = {
      BDT: '৳',
      USD: '$',
      GBP: '£',
      EUR: '€',
      SGD: 'S$',
      MYR: 'RM',
      THB: '฿',
      IDR: 'Rp',
      NPR: '₨',
      CNY: '¥',
      JPY: '¥',
      CAD: 'C$',
      INR: '₹'
    };

    const ASSET_CATEGORIES = [
      'Fixed Deposit Receipt',
      'Deposit Pension Scheme',
      'Savings Account',
      'Current Account',
      'RFCD Account',
      'Sanchaypatra',
      'Treasury Bond',
      'Treasury Bill',
      'Prize Bond',
      'Mutual Fund',
      'Investment',
      'Share',
      'Crypto',
      'Personal Lending',
      'Cash',
      'Other'
    ];

    const LIABILITY_CATEGORIES = [
      'Credit Card',
      'Personal Loan',
      'Home Loan',
      'Auto Loan',
      'Lending',
      'Other'
    ];

    const ASSET_GROUP_ORDER = {
      'Fixed Deposit Receipt': 1,
      'Deposit Pension Scheme': 1,
      'Savings Account': 1,
      'Current Account': 1,
      'RFCD Account': 1,
      'Sanchaypatra': 2,
      'Treasury Bond': 2,
      'Treasury Bill': 2,
      'Prize Bond': 2,
      'Mutual Fund': 3,
      'Investment': 3,
      'Share': 3,
      'Crypto': 3,
      'Personal Lending': 4,
      'Cash': 4,
      'Other': 4
    };

    const LIABILITY_GROUP_ORDER = {
      'Credit Card': 1,
      'Personal Loan': 2,
      'Home Loan': 2,
      'Auto Loan': 2,
      'Lending': 3,
      'Other': 3
    };

    const DEFAULT_STATE = (() => {
      try {
        const el = document.getElementById('embeddedDatabasePayload');
        if (el && el.textContent.trim()) {
          return JSON.parse(el.textContent);
        }
      } catch (e) {}
      return {
        activePageId: 'dashboard',
        asOnDate: '02 December 2026',
        assetDisplayCurrency: 'BDT',
        fxRatesToBDT: { ...DEFAULT_FX_RATES },
        assets: [],
        liabilities: [],
        bankLoans: [],
        activeBankLoanId: null,
        nonBankLenders: []
      };
    })();

    let appState = null;
    let assetFilterCat = 'ALL';
    let liabilityFilterCat = 'ALL';
    let assetSortCol = null;
    let assetSortDir = 'asc';
    let liabilitySortCol = null;
    let liabilitySortDir = 'asc';
    let assetChartInstance = null;
    let liabilityChartInstance = null;
    let modalCustomScheduleRows = [];
    let activeCalendarTargetId = null;
    let activeCalendarFormat = 'long';
    let calendarViewYear = 2026;
    let calendarViewMonth = 11;

    function getAssetTypeTextColor(category) {
      const map = {
        'Fixed Deposit Receipt': 'text-emerald-600 dark:text-emerald-400',
        'Deposit Pension Scheme': 'text-teal-600 dark:text-teal-400',
        'Savings Account': 'text-cyan-600 dark:text-cyan-400',
        'Current Account': 'text-sky-600 dark:text-sky-400',
        'RFCD Account': 'text-blue-600 dark:text-blue-400',
        'Sanchaypatra': 'text-indigo-600 dark:text-indigo-400',
        'Treasury Bond': 'text-violet-600 dark:text-violet-400',
        'Treasury Bill': 'text-purple-600 dark:text-purple-400',
        'Prize Bond': 'text-fuchsia-600 dark:text-fuchsia-400',
        'Mutual Fund': 'text-amber-600 dark:text-amber-400',
        'Investment': 'text-orange-600 dark:text-orange-400',
        'Share': 'text-lime-600 dark:text-lime-400',
        'Crypto': 'text-yellow-600 dark:text-yellow-400',
        'Personal Lending': 'text-pink-600 dark:text-pink-400',
        'Cash': 'text-green-600 dark:text-green-400',
        'Other': 'text-slate-600 dark:text-slate-400'
      };
      return map[category] || 'text-slate-600 dark:text-slate-400';
    }

    function getLiabilityTypeTextColor(category) {
      const map = {
        'Credit Card': 'text-rose-600 dark:text-rose-400',
        'Personal Loan': 'text-indigo-600 dark:text-indigo-400',
        'Home Loan': 'text-violet-600 dark:text-violet-400',
        'Auto Loan': 'text-sky-600 dark:text-sky-400',
        'Lending': 'text-amber-600 dark:text-amber-400',
        'Other': 'text-slate-600 dark:text-slate-400'
      };
      return map[category] || 'text-slate-600 dark:text-slate-400';
    }

    function getAssetGroupRank(cat) {
      return ASSET_GROUP_ORDER[cat] || 4;
    }

    function getLiabilityGroupRank(cat) {
      return LIABILITY_GROUP_ORDER[cat] || 3;
    }

    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatMoney(num) {
      const val = Number(num) || 0;
      return val.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }

    function formatCurrencySpan(currencyCode) {
      const sym = CURRENCY_SYMBOLS[currencyCode] || currencyCode || '৳';
      return `<span class="currency-symbol">${escapeHtml(sym)}</span>`;
    }

    function getFxRates() {
      return { ...DEFAULT_FX_RATES, ...(appState && appState.fxRatesToBDT ? appState.fxRatesToBDT : {}) };
    }

    function convertToBDT(amount, currency) {
      const val = Number(amount) || 0;
      const code = (currency || 'BDT').toUpperCase();
      if (code === 'BDT') return val;
      const rates = getFxRates();
      const rate = Number(rates[code]) || 1;
      return val * rate;
    }

    function convertFromBDT(bdtAmount, targetCurrency) {
      const val = Number(bdtAmount) || 0;
      const code = (targetCurrency || 'BDT').toUpperCase();
      if (code === 'BDT') return val;
      const rates = getFxRates();
      const rate = Number(rates[code]) || 1;
      return rate > 0 ? val / rate : val;
    }

    function openIndexedDB() {
      return new Promise((resolve) => {
        if (!window.indexedDB) {
          resolve(null);
          return;
        }
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = (e) => resolve(e.target.result);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    async function loadFromIndexedDB() {
      const db = await openIndexedDB();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const req = store.get(IDB_RECORD_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    async function saveToIndexedDB(stateObj) {
      const db = await openIndexedDB();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const store = tx.objectStore(IDB_STORE);
          store.put(JSON.parse(JSON.stringify(stateObj)), IDB_RECORD_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    }

    function normalizeState(raw) {
      const base = raw && typeof raw === 'object' ? raw : {};
      const bankLoans = Array.isArray(base.bankLoans) ? base.bankLoans.map((loan) => ({
        id: loan.id || ('bl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
        bankName: loan.bankName || loan.title || 'Bank Loan',
        loanProduct: loan.loanProduct || loan.customerName || 'Personal Loan',
        liabilityType: loan.liabilityType || 'Personal Loan',
        accountNumber: loan.accountNumber || '',
        disbursedAmount: Number(loan.disbursedAmount) || 0,
        tenureMonths: Number(loan.tenureMonths) || (Array.isArray(loan.schedule) ? loan.schedule.length : 12),
        interestRate: Number(loan.interestRate) || 0,
        startDate: loan.startDate || '',
        monthlyEmi: Number(loan.monthlyEmi) || 0,
        schedule: Array.isArray(loan.schedule) ? loan.schedule.map((r, idx) => ({
          installmentNo: Number(r.installmentNo) || (idx + 1),
          date: r.date || '',
          emi: Number(r.emi) || 0,
          interest: Number(r.interest) || 0,
          principal: Number(r.principal) || 0,
          paid: Boolean(r.paid)
        })) : []
      })) : [];

      const activeLoanId = bankLoans.some(l => l.id === base.activeBankLoanId)
        ? base.activeBankLoanId
        : (bankLoans.length > 0 ? bankLoans[0].id : null);

      return {
        activePageId: base.activePageId || 'dashboard',
        asOnDate: base.asOnDate || '02 December 2026',
        assetDisplayCurrency: base.assetDisplayCurrency || 'BDT',
        fxRatesToBDT: { ...DEFAULT_FX_RATES, ...(base.fxRatesToBDT || {}) },
        assets: Array.isArray(base.assets) ? base.assets.map(a => ({
          id: a.id || ('ast_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          bankEntity: a.bankEntity || '',
          description: a.description || '',
          category: a.category || 'Other',
          currency: a.currency || 'BDT',
          amount: Number(a.amount) || 0,
          interestRate: Number(a.interestRate) || 0,
          rateType: a.rateType || 'Fixed',
          tenureDuration: a.tenureDuration || '',
          maturityDate: a.maturityDate || ''
        })) : [],
        liabilities: Array.isArray(base.liabilities) ? base.liabilities.map(l => ({
          id: l.id || ('lia_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          bankEntity: l.bankEntity || '',
          description: l.description || '',
          category: l.category || 'Other',
          currency: l.currency || 'BDT',
          amount: Number(l.amount) || 0,
          interestRate: Number(l.interestRate) || 0,
          rateType: l.rateType || 'Fixed',
          tenureDuration: l.tenureDuration || '',
          maturityDate: l.maturityDate || ''
        })) : [],
        bankLoans,
        activeBankLoanId: activeLoanId,
        nonBankLenders: Array.isArray(base.nonBankLenders) ? base.nonBankLenders.map(n => ({
          id: n.id || ('nbl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          name: n.name || '',
          borrowedAmount: Number(n.borrowedAmount) || 0,
          borrowingDate: n.borrowingDate || '',
          tenureRemarks: n.tenureRemarks || '',
          installments: Array.isArray(n.installments) ? n.installments.map(ins => ({
            id: ins.id || ('ins_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
            date: ins.date || '',
            amount: Number(ins.amount) || 0,
            remarks: ins.remarks || ''
          })) : []
        })) : []
      };
    }

    
    async function fetchInitialDatabaseJson() {
      try {
        const res = await fetch('./database.json', { cache: 'no-store' });
        if (res.ok) return await res.json();
      } catch (e) {}
      return null;
    }

    async function loadStateWithPersistence() {
      let loaded = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch (e) {}

      if (!loaded) {
        try {
          const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
          if (backupRaw) loaded = JSON.parse(backupRaw);
        } catch (e) {}
      }

      if (!loaded) {
        loaded = await loadFromIndexedDB();
      }

      try {
        LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
      } catch (e) {}

      if (!loaded) {
        loaded = (await fetchInitialDatabaseJson()) || DEFAULT_STATE;
      }

      appState = normalizeState(loaded);
      syncEmbeddedPayload();
      try {
        const serialized = JSON.stringify(appState);
        localStorage.setItem(STORAGE_KEY, serialized);
        localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
      } catch (e) {}
      await saveToIndexedDB(appState);
    }

    function syncEmbeddedPayload() {
      try {
        const payloadEl = document.getElementById('embeddedDatabasePayload');
        if (payloadEl) {
          payloadEl.textContent = JSON.stringify(appState, null, 2);
        }
      } catch (e) {}
    }

    async function saveState() {
      if (!appState) return;
      appState.lastUpdated = new Date().toISOString();
      syncEmbeddedPayload();
      try {
        const serialized = JSON.stringify(appState);
        localStorage.setItem(STORAGE_KEY, serialized);
        localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
      } catch (e) {}
      await saveToIndexedDB(appState);
    }

    function showToast(message, type = 'success') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const colors = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        info: 'bg-slate-800 text-white border-slate-700'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold flex items-center justify-between gap-3 animate-fade-in ${colors[type] || colors.info}`;
      el.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" onclick="this.parentElement.remove()" class="opacity-75 hover:opacity-100 cursor-pointer">✕</button>`;
      container.appendChild(el);
      setTimeout(() => {
        if (el.parentElement) el.remove();
      }, 3600);
    }

    function toggleTheme() {
      const htmlEl = document.documentElement;
      const isDark = htmlEl.classList.toggle('dark');
      try {
        localStorage.setItem('finance360_theme', isDark ? 'dark' : 'light');
      } catch (e) {}
      updateThemeIcons();
      renderAll();
    }

    function updateThemeIcons() {
      const isDark = document.documentElement.classList.contains('dark');
      const sun = document.getElementById('sunIcon');
      const moon = document.getElementById('moonIcon');
      if (sun) sun.classList.toggle('hidden', !isDark);
      if (moon) moon.classList.toggle('hidden', isDark);
    }

    function toggleDataMenu() {
      const dd = document.getElementById('dataMenuDropdown');
      if (dd) dd.classList.toggle('hidden');
    }

    function closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    }

    function openConfirm(title, message, onConfirm) {
      document.getElementById('confirmTitle').textContent = title;
      document.getElementById('confirmMessage').textContent = message;
      const okBtn = document.getElementById('confirmOkBtn');
      okBtn.onclick = async () => {
        closeModal('confirmModal');
        if (typeof onConfirm === 'function') await onConfirm();
      };
      document.getElementById('confirmModal').classList.remove('hidden');
    }

    function renderNavigationTabs() {
      const pages = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'assets', label: 'Assets Portfolio' },
        { id: 'liabilities', label: 'Liabilities' },
        { id: 'bank-liabilities', label: 'Bank Loans & EMI' },
        { id: 'non-bank-liabilities', label: 'Non-Bank Lenders' }
      ];
      const container = document.getElementById('pageTabsContainer');
      if (!container) return;
      container.innerHTML = pages.map(p => {
        const active = appState.activePageId === p.id;
        return `<button type="button" onclick="switchPage('${p.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
          active
            ? 'bg-emerald-500 text-navy-950 shadow-sm'
            : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
        }">${escapeHtml(p.label)}</button>`;
      }).join('');
    }

    function switchPage(pageId) {
      appState.activePageId = pageId;
      saveState();
      renderNavigationTabs();
      ['dashboard', 'assets', 'liabilities', 'bank-liabilities', 'non-bank-liabilities'].forEach(id => {
        const sec = document.getElementById('page-' + id);
        if (sec) sec.classList.toggle('hidden', id !== pageId);
      });
      renderAll();
    }

    function computeLoanMetrics(loan) {
      const schedule = Array.isArray(loan.schedule) ? loan.schedule : [];
      let remainingPrincipal = 0;
      let remainingInterest = 0;
      let paidCount = 0;
      let unpaidCount = 0;
      let nextDueDate = '';

      schedule.forEach(row => {
        if (row.paid) {
          paidCount += 1;
        } else {
          unpaidCount += 1;
          remainingPrincipal += Number(row.principal) || 0;
          remainingInterest += Number(row.interest) || 0;
          if (!nextDueDate && row.date) nextDueDate = row.date;
        }
      });

      const lastDate = schedule.length > 0 ? schedule[schedule.length - 1].date : '';
      return {
        remainingPrincipal,
        remainingInterest,
        paidCount,
        unpaidCount,
        totalInstallments: schedule.length,
        nextDueDate,
        maturityDate: lastDate
      };
    }

    function getConsolidatedAssets() {
      const list = (appState.assets || []).map(a => ({
        ...a,
        bdtAmount: convertToBDT(a.amount, a.currency)
      }));
      return list.sort((a, b) => {
        const ga = getAssetGroupRank(a.category);
        const gb = getAssetGroupRank(b.category);
        if (ga !== gb) return ga - gb;
        const ca = ASSET_CATEGORIES.indexOf(a.category);
        const cb = ASSET_CATEGORIES.indexOf(b.category);
        if (ca !== cb) return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
        return (a.bankEntity || '').localeCompare(b.bankEntity || '');
      });
    }

    function getConsolidatedLiabilities() {
      const manual = (appState.liabilities || []).map(l => ({
        ...l,
        source: 'manual',
        bdtAmount: convertToBDT(l.amount, l.currency),
        unaccruedInterest: 0
      }));

      const bankDerived = (appState.bankLoans || []).map(loan => {
        const m = computeLoanMetrics(loan);
        return {
          id: loan.id,
          source: 'bankLoan',
          bankEntity: loan.bankName,
          description: `${loan.loanProduct}${loan.accountNumber ? ' (' + loan.accountNumber + ')' : ''}`,
          category: loan.liabilityType || 'Personal Loan',
          currency: 'BDT',
          amount: m.remainingPrincipal,
          bdtAmount: m.remainingPrincipal,
          unaccruedInterest: m.remainingInterest,
          interestRate: Number(loan.interestRate) || 0,
          rateType: 'Fixed',
          tenureDuration: `${m.unpaidCount}/${m.totalInstallments} EMIs left`,
          maturityDate: m.maturityDate || ''
        };
      });

      const lenderDerived = (appState.nonBankLenders || []).map(n => {
        const paid = (n.installments || []).reduce((s, ins) => s + (Number(ins.amount) || 0), 0);
        const due = Math.max(0, (Number(n.borrowedAmount) || 0) - paid);
        return {
          id: n.id,
          source: 'nonBankLender',
          bankEntity: n.name,
          description: n.tenureRemarks ? `Personal Borrowing — ${n.tenureRemarks}` : 'Personal Borrowing',
          category: 'Lending',
          currency: 'BDT',
          amount: due,
          bdtAmount: due,
          unaccruedInterest: 0,
          interestRate: 0,
          rateType: 'Fixed',
          tenureDuration: n.tenureRemarks || '',
          maturityDate: n.borrowingDate || ''
        };
      });

      const combined = [...manual, ...bankDerived, ...lenderDerived];
      return combined.sort((a, b) => {
        const ga = getLiabilityGroupRank(a.category);
        const gb = getLiabilityGroupRank(b.category);
        if (ga !== gb) return ga - gb;
        const ca = LIABILITY_CATEGORIES.indexOf(a.category);
        const cb = LIABILITY_CATEGORIES.indexOf(b.category);
        if (ca !== cb) return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
        return (a.bankEntity || '').localeCompare(b.bankEntity || '');
      });
    }

    function updateStatementDateLabels() {
      const dateStr = appState.asOnDate || '02 December 2026';
      const headerEl = document.getElementById('headerAsOnDate');
      if (headerEl) headerEl.textContent = dateStr;
      document.querySelectorAll('.js-date-label').forEach(el => {
        el.textContent = dateStr;
      });
    }

    function renderAll() {
      if (!appState) return;
      updateStatementDateLabels();
      renderDashboardPage();
      renderAssetsPage();
      renderLiabilitiesPage();
      renderBankLoansPage();
      renderNonBankLendersPage();
    }

    function renderDashboardPage() {
      const assets = getConsolidatedAssets();
      const liabilities = getConsolidatedLiabilities();

      const totalAssetBDT = assets.reduce((sum, a) => sum + a.bdtAmount, 0);
      const totalLiabilityBDT = liabilities.reduce((sum, l) => sum + l.bdtAmount, 0);
      const totalEquityBDT = totalAssetBDT - totalLiabilityBDT;

      document.getElementById('kpiTotalAsset').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalAssetBDT)}`;
      document.getElementById('kpiTotalLiability').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalLiabilityBDT)}`;
      document.getElementById('kpiTotalEquity').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalEquityBDT)}`;
      document.getElementById('tableTotalAsset').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalAssetBDT)}`;
      document.getElementById('tableTotalLiability').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalLiabilityBDT)}`;

      document.getElementById('dashAssetCountBadge').textContent = assets.length;
      document.getElementById('dashLiabilityCountBadge').textContent = liabilities.length;

      const dashAssetsBody = document.getElementById('dashAssetsTableBody');
      if (assets.length === 0) {
        dashAssetsBody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-xs text-slate-400">No assets recorded yet. Click "Manage Assets →" to add your first entry.</td></tr>`;
      } else {
        dashAssetsBody.innerHTML = assets.map((a, idx) => `
          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-xs">
            <td class="py-2.5 px-2.5 font-mono text-slate-400">${idx + 1}</td>
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(a.bankEntity)}</div>
              <div class="text-[11px] flex flex-wrap items-center gap-1.5">
                <span class="font-bold ${getAssetTypeTextColor(a.category)}">${escapeHtml(a.category)}</span>
                ${a.description ? `<span class="text-slate-400">• ${escapeHtml(a.description)}</span>` : ''}
              </div>
            </td>
            <td class="py-2.5 px-2.5 text-right font-mono">${(Number(a.interestRate) || 0).toFixed(2)}%</td>
            <td class="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
              ${formatCurrencySpan('BDT')} ${formatMoney(a.bdtAmount)}
              ${a.currency !== 'BDT' ? `<div class="text-[10px] font-normal text-slate-400">${formatCurrencySpan(a.currency)} ${formatMoney(a.amount)}</div>` : ''}
            </td>
            <td class="py-2.5 px-3 text-right text-[11px] text-slate-500 dark:text-slate-400">
              ${escapeHtml(a.tenureDuration || a.maturityDate || '—')}
            </td>
          </tr>
        `).join('');
      }

      const dashLiabBody = document.getElementById('dashLiabilitiesTableBody');
      if (liabilities.length === 0) {
        dashLiabBody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-xs text-slate-400">No liabilities recorded yet. Click "Manage Liabilities →" to add entries.</td></tr>`;
      } else {
        dashLiabBody.innerHTML = liabilities.map((l, idx) => `
          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-xs">
            <td class="py-2.5 px-2.5 font-mono text-slate-400">${idx + 1}</td>
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(l.bankEntity)}</div>
              <div class="text-[11px] flex flex-wrap items-center gap-1.5">
                <span class="font-bold ${getLiabilityTypeTextColor(l.category)}">${escapeHtml(l.category)}</span>
                ${l.description ? `<span class="text-slate-400">• ${escapeHtml(l.description)}</span>` : ''}
              </div>
            </td>
            <td class="py-2.5 px-2.5 text-right font-mono">${(Number(l.interestRate) || 0).toFixed(2)}%</td>
            <td class="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
              ${formatCurrencySpan('BDT')} ${formatMoney(l.bdtAmount)}
            </td>
            <td class="py-2.5 px-3 text-right text-[11px] text-slate-500 dark:text-slate-400">
              ${escapeHtml(l.tenureDuration || l.maturityDate || '—')}
            </td>
          </tr>
        `).join('');
      }
    }

    function changeAssetDisplayCurrency(curr) {
      appState.assetDisplayCurrency = curr || 'BDT';
      saveState();
      renderAssetsPage();
    }

    function toggleAssetColumnSort(col) {
      if (assetSortCol === col) {
        assetSortDir = assetSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        assetSortCol = col;
        assetSortDir = 'asc';
      }
      renderAssetsPage();
    }

    function renderAssetsPage() {
      const dispCurr = appState.assetDisplayCurrency || 'BDT';
      const currSym = CURRENCY_SYMBOLS[dispCurr] || dispCurr;

      const selectEl = document.getElementById('assetDisplayCurrencySelect');
      if (selectEl) selectEl.value = dispCurr;

      document.getElementById('page2TotalCurrencyCode').textContent = dispCurr;
      document.getElementById('page2TotalCurrencySymbol').textContent = currSym;
      document.querySelectorAll('.js-asset-curr-sym').forEach(el => {
        el.textContent = currSym;
      });

      const allAssets = getConsolidatedAssets();
      let totalDisp = 0;
      let weightedSum = 0;

      const byType = {};
      allAssets.forEach(a => {
        const dispAmt = convertFromBDT(a.bdtAmount, dispCurr);
        totalDisp += dispAmt;
        weightedSum += dispAmt * (Number(a.interestRate) || 0);
        if (!byType[a.category]) {
          byType[a.category] = { category: a.category, count: 0, amount: 0, weightedSum: 0 };
        }
        byType[a.category].count += 1;
        byType[a.category].amount += dispAmt;
        byType[a.category].weightedSum += dispAmt * (Number(a.interestRate) || 0);
      });

      const avgYield = totalDisp > 0 ? weightedSum / totalDisp : 0;
      document.getElementById('page2TotalAsset').textContent = formatMoney(totalDisp);
      document.getElementById('page2WeightedAvgRate').textContent = avgYield.toFixed(2);
      document.getElementById('page2TableAvgRate').textContent = `Weighted Average: ${avgYield.toFixed(2)}%`;
      document.getElementById('page2TableTotalAsset').innerHTML = `${formatCurrencySpan(dispCurr)} ${formatMoney(totalDisp)}`;

      const breakdownRows = Object.values(byType).sort((a, b) => {
        const ga = getAssetGroupRank(a.category);
        const gb = getAssetGroupRank(b.category);
        if (ga !== gb) return ga - gb;
        return ASSET_CATEGORIES.indexOf(a.category) - ASSET_CATEGORIES.indexOf(b.category);
      });

      const breakdownBody = document.getElementById('assetBreakdownTableBody');
      if (breakdownRows.length === 0) {
        breakdownBody.innerHTML = `<tr><td colspan="5" class="py-4 px-3.5 text-center text-xs text-slate-400">No asset categories to display.</td></tr>`;
      } else {
        breakdownBody.innerHTML = breakdownRows.map(r => {
          const share = totalDisp > 0 ? (r.amount / totalDisp) * 100 : 0;
          const wRate = r.amount > 0 ? r.weightedSum / r.amount : 0;
          const active = assetFilterCat === r.category;
          return `
            <tr onclick="assetFilterCat = (assetFilterCat === '${escapeHtml(r.category)}' ? 'ALL' : '${escapeHtml(r.category)}'); renderAssetsPage();" class="cursor-pointer text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50 ${active ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''}">
              <td class="py-2 px-3.5 font-bold ${getAssetTypeTextColor(r.category)}">${escapeHtml(r.category)}</td>
              <td class="py-2 px-3 text-center font-mono">${r.count}</td>
              <td class="py-2 px-3.5 text-right font-mono tabular-nums font-semibold">${formatMoney(r.amount)}</td>
              <td class="py-2 px-3.5 text-right font-mono">${share.toFixed(2)}%</td>
              <td class="py-2 px-3.5 text-right font-mono text-indigo-600 dark:text-indigo-400">${wRate.toFixed(2)}%</td>
            </tr>
          `;
        }).join('');
      }

      document.getElementById('assetBreakdownTotalCount').textContent = allAssets.length;
      document.getElementById('assetBreakdownTotalAmt').textContent = formatMoney(totalDisp);
      document.getElementById('assetBreakdownTotalRate').textContent = `${avgYield.toFixed(2)}%`;

      const clearBtn = document.getElementById('clearAssetTypeFilterBtn');
      if (clearBtn) clearBtn.classList.toggle('hidden', assetFilterCat === 'ALL');
      const dropdown = document.getElementById('assetTypeDropdownFilter');
      if (dropdown) dropdown.value = assetFilterCat;

      const searchQ = (document.getElementById('assetSearchInput')?.value || '').trim().toLowerCase();
      let filtered = allAssets.filter(a => {
        if (assetFilterCat !== 'ALL' && a.category !== assetFilterCat) return false;
        if (searchQ) {
          const hay = `${a.bankEntity} ${a.description} ${a.category} ${a.tenureDuration} ${a.maturityDate}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      });

      if (assetSortCol) {
        filtered = [...filtered].sort((a, b) => {
          let va = a[assetSortCol];
          let vb = b[assetSortCol];
          if (assetSortCol === 'amount') {
            va = a.bdtAmount;
            vb = b.bdtAmount;
          } else if (assetSortCol === 'tenure') {
            va = a.maturityDate || '';
            vb = b.maturityDate || '';
          }
          if (typeof va === 'number' && typeof vb === 'number') {
            return assetSortDir === 'asc' ? va - vb : vb - va;
          }
          return assetSortDir === 'asc'
            ? String(va || '').localeCompare(String(vb || ''))
            : String(vb || '').localeCompare(String(va || ''));
        });
      }

      const tbody = document.getElementById('assetsTableBody');
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-8 px-4 text-center text-xs text-slate-400">No assets found matching the current view. Click "+ Add New Asset" to begin.</td></tr>`;
      } else {
        tbody.innerHTML = filtered.map((a, idx) => {
          const dispAmt = convertFromBDT(a.bdtAmount, dispCurr);
          return `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-xs">
              <td class="py-3 px-4 font-mono text-slate-400">${idx + 1}</td>
              <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">${escapeHtml(a.bankEntity)}</td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escapeHtml(a.description || '—')}</td>
              <td class="py-3 px-4 font-bold ${getAssetTypeTextColor(a.category)}">${escapeHtml(a.category)}</td>
              <td class="py-3 px-4 text-right font-mono">${(Number(a.interestRate) || 0).toFixed(2)}% <span class="text-[10px] text-slate-400">${escapeHtml(a.rateType || '')}</span></td>
              <td class="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                ${formatCurrencySpan(dispCurr)} ${formatMoney(dispAmt)}
                ${a.currency !== dispCurr ? `<div class="text-[10px] font-normal text-slate-400">${formatCurrencySpan(a.currency)} ${formatMoney(a.amount)}</div>` : ''}
              </td>
              <td class="py-3 px-4 text-center text-slate-500 dark:text-slate-400">${escapeHtml(a.tenureDuration || '—')}</td>
              <td class="py-3 px-4 text-right text-slate-500 dark:text-slate-400">${escapeHtml(a.maturityDate || '—')}</td>
              <td class="py-3 px-4 text-center">
                <div class="inline-flex items-center gap-1.5">
                  <button type="button" onclick="openItemModal('asset', '${escapeHtml(a.id)}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold cursor-pointer">Edit</button>
                  <button type="button" onclick="deleteItem('asset', '${escapeHtml(a.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer">Del</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }

      renderDoughnutChart('assetAllocationChart', 'asset', breakdownRows.map(r => r.category), breakdownRows.map(r => r.amount));
    }

    function toggleLiabilityColumnSort(col) {
      if (liabilitySortCol === col) {
        liabilitySortDir = liabilitySortDir === 'asc' ? 'desc' : 'asc';
      } else {
        liabilitySortCol = col;
        liabilitySortDir = 'asc';
      }
      renderLiabilitiesPage();
    }

    function renderLiabilitiesPage() {
      const allLiabs = getConsolidatedLiabilities();
      let totalPrincipal = 0;
      let totalUnaccrued = 0;
      let weightedSum = 0;

      const byType = {};
      allLiabs.forEach(l => {
        totalPrincipal += l.bdtAmount;
        totalUnaccrued += Number(l.unaccruedInterest) || 0;
        weightedSum += l.bdtAmount * (Number(l.interestRate) || 0);
        if (!byType[l.category]) {
          byType[l.category] = { category: l.category, count: 0, amount: 0, weightedSum: 0 };
        }
        byType[l.category].count += 1;
        byType[l.category].amount += l.bdtAmount;
        byType[l.category].weightedSum += l.bdtAmount * (Number(l.interestRate) || 0);
      });

      const avgCost = totalPrincipal > 0 ? weightedSum / totalPrincipal : 0;
      document.getElementById('page3TotalLiability').textContent = formatMoney(totalPrincipal);
      document.getElementById('page3WeightedAvgRate').textContent = avgCost.toFixed(2);
      document.getElementById('page3TableAvgRate').textContent = `Weighted Average: ${avgCost.toFixed(2)}%`;
      document.getElementById('page3TableTotalLiability').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalPrincipal)}`;
      document.getElementById('page3TableLiabilityWithInterest').innerHTML = `${formatCurrencySpan('BDT')} ${formatMoney(totalPrincipal + totalUnaccrued)}`;

      const breakdownRows = Object.values(byType).sort((a, b) => {
        const ga = getLiabilityGroupRank(a.category);
        const gb = getLiabilityGroupRank(b.category);
        if (ga !== gb) return ga - gb;
        return LIABILITY_CATEGORIES.indexOf(a.category) - LIABILITY_CATEGORIES.indexOf(b.category);
      });

      const breakdownBody = document.getElementById('liabilityBreakdownTableBody');
      if (breakdownRows.length === 0) {
        breakdownBody.innerHTML = `<tr><td colspan="5" class="py-4 px-3.5 text-center text-xs text-slate-400">No liability categories to display.</td></tr>`;
      } else {
        breakdownBody.innerHTML = breakdownRows.map(r => {
          const share = totalPrincipal > 0 ? (r.amount / totalPrincipal) * 100 : 0;
          const wRate = r.amount > 0 ? r.weightedSum / r.amount : 0;
          const active = liabilityFilterCat === r.category;
          return `
            <tr onclick="liabilityFilterCat = (liabilityFilterCat === '${escapeHtml(r.category)}' ? 'ALL' : '${escapeHtml(r.category)}'); renderLiabilitiesPage();" class="cursor-pointer text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50 ${active ? 'bg-rose-50/70 dark:bg-rose-950/30' : ''}">
              <td class="py-2 px-3.5 font-bold ${getLiabilityTypeTextColor(r.category)}">${escapeHtml(r.category)}</td>
              <td class="py-2 px-3 text-center font-mono">${r.count}</td>
              <td class="py-2 px-3.5 text-right font-mono tabular-nums font-semibold">${formatMoney(r.amount)}</td>
              <td class="py-2 px-3.5 text-right font-mono">${share.toFixed(2)}%</td>
              <td class="py-2 px-3.5 text-right font-mono">${wRate.toFixed(2)}%</td>
            </tr>
          `;
        }).join('');
      }

      document.getElementById('liabilityBreakdownTotalCount').textContent = allLiabs.length;
      document.getElementById('liabilityBreakdownTotalAmt').textContent = formatMoney(totalPrincipal);
      document.getElementById('liabilityBreakdownTotalRate').textContent = `${avgCost.toFixed(2)}%`;

      const clearBtn = document.getElementById('clearLiabilityTypeFilterBtn');
      if (clearBtn) clearBtn.classList.toggle('hidden', liabilityFilterCat === 'ALL');

      const searchQ = (document.getElementById('liabilitySearchInput')?.value || '').trim().toLowerCase();
      let filtered = allLiabs.filter(l => {
        if (liabilityFilterCat !== 'ALL' && l.category !== liabilityFilterCat) return false;
        if (searchQ) {
          const hay = `${l.bankEntity} ${l.description} ${l.category} ${l.tenureDuration} ${l.maturityDate}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      });

      if (liabilitySortCol) {
        filtered = [...filtered].sort((a, b) => {
          let va = a[liabilitySortCol];
          let vb = b[liabilitySortCol];
          if (liabilitySortCol === 'amount') {
            va = a.bdtAmount;
            vb = b.bdtAmount;
          } else if (liabilitySortCol === 'tenure') {
            va = a.maturityDate || '';
            vb = b.maturityDate || '';
          }
          if (typeof va === 'number' && typeof vb === 'number') {
            return liabilitySortDir === 'asc' ? va - vb : vb - va;
          }
          return liabilitySortDir === 'asc'
            ? String(va || '').localeCompare(String(vb || ''))
            : String(vb || '').localeCompare(String(va || ''));
        });
      }

      const tbody = document.getElementById('liabilitiesTableBody');
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-8 px-4 text-center text-xs text-slate-400">No liabilities found matching the current view.</td></tr>`;
      } else {
        tbody.innerHTML = filtered.map((l, idx) => {
          let actionHtml = '';
          if (l.source === 'manual') {
            actionHtml = `
              <div class="inline-flex items-center gap-1.5">
                <button type="button" onclick="openItemModal('liability', '${escapeHtml(l.id)}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold cursor-pointer">Edit</button>
                <button type="button" onclick="deleteItem('liability', '${escapeHtml(l.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer">Del</button>
              </div>
            `;
          } else if (l.source === 'bankLoan') {
            actionHtml = `<button type="button" onclick="appState.activeBankLoanId='${escapeHtml(l.id)}'; switchPage('bank-liabilities');" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold cursor-pointer">Schedule</button>`;
          } else {
            actionHtml = `<button type="button" onclick="switchPage('non-bank-liabilities');" class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 font-bold cursor-pointer">Lender</button>`;
          }

          return `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-xs">
              <td class="py-3 px-4 font-mono text-slate-400">${idx + 1}</td>
              <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">${escapeHtml(l.bankEntity)}</td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escapeHtml(l.description || '—')}</td>
              <td class="py-3 px-4 font-bold ${getLiabilityTypeTextColor(l.category)}">${escapeHtml(l.category)}</td>
              <td class="py-3 px-4 text-right font-mono">${(Number(l.interestRate) || 0).toFixed(2)}%</td>
              <td class="py-3 px-4 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">${formatCurrencySpan('BDT')} ${formatMoney(l.bdtAmount)}</td>
              <td class="py-3 px-4 text-center text-slate-500 dark:text-slate-400">${escapeHtml(l.tenureDuration || '—')}</td>
              <td class="py-3 px-4 text-right text-slate-500 dark:text-slate-400">${escapeHtml(l.maturityDate || '—')}</td>
              <td class="py-3 px-4 text-center">${actionHtml}</td>
            </tr>
          `;
        }).join('');
      }

      renderDoughnutChart('liabilityAllocationChart', 'liability', breakdownRows.map(r => r.category), breakdownRows.map(r => r.amount));
    }

    function renderDoughnutChart(canvasId, kind, labels, values) {
      const canvas = document.getElementById(canvasId);
      if (!canvas || typeof Chart === 'undefined') return;
      if (kind === 'asset' && assetChartInstance) {
        assetChartInstance.destroy();
        assetChartInstance = null;
      }
      if (kind === 'liability' && liabilityChartInstance) {
        liabilityChartInstance.destroy();
        liabilityChartInstance = null;
      }

      const isDark = document.documentElement.classList.contains('dark');
      const palette = kind === 'asset'
        ? ['#10b981', '#06b6d4', '#6366f1', '#8b5cf6', '#f59e0b', '#ec4899', '#14b8a6', '#84cc16']
        : ['#f43f5e', '#6366f1', '#8b5cf6', '#0ea5e9', '#f59e0b', '#64748b'];

      const chart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: labels.length ? labels : ['No Data'],
          datasets: [{
            data: values.length ? values : [1],
            backgroundColor: values.length ? palette : [isDark ? '#1e293b' : '#e2e8f0'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'right',
              labels: {
                boxWidth: 10,
                font: { size: 11 },
                color: isDark ? '#cbd5e1' : '#334155'
              }
            }
          }
        }
      });

      if (kind === 'asset') assetChartInstance = chart;
      else liabilityChartInstance = chart;
    }

    function openItemModal(type, editId = null) {
      document.getElementById('itemTypeInput').value = type;
      document.getElementById('itemIdInput').value = editId || '';

      const catSelect = document.getElementById('itemCategoryInput');
      const cats = type === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;
      catSelect.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

      document.getElementById('itemModalTitle').textContent = editId
        ? (type === 'asset' ? 'Edit Asset' : 'Edit Liability')
        : (type === 'asset' ? 'Add New Asset' : 'Add New Liability');
      document.getElementById('itemCategoryLabel').textContent = type === 'asset' ? 'Asset Type *' : 'Liability Type *';
      document.getElementById('itemPlanLabel').textContent = type === 'asset' ? 'Asset Description' : 'Liability Description';

      if (editId) {
        const list = type === 'asset' ? appState.assets : appState.liabilities;
        const item = list.find(x => x.id === editId);
        if (item) {
          document.getElementById('itemNameInput').value = item.bankEntity || '';
          catSelect.value = item.category || cats[0];
          document.getElementById('itemPlanInput').value = item.description || '';
          document.getElementById('itemCurrencyInput').value = item.currency || 'BDT';
          document.getElementById('itemAmountInput').value = item.amount || '';
          document.getElementById('itemRateInput').value = item.interestRate || '';
          document.getElementById('itemRateTypeInput').value = item.rateType || 'Fixed';

          const dur = item.tenureDuration || '';
          const match = dur.match(/^([\d.]+)\s*(Day\(s\)|Month\(s\)|Year\(s\))$/i);
          if (match) {
            document.getElementById('assetTenureValueInput').value = match[1];
            document.getElementById('assetTenureUnitInput').value = match[2];
          } else if (dur === 'Flexible') {
            document.getElementById('assetTenureValueInput').value = '';
            document.getElementById('assetTenureUnitInput').value = 'Flexible';
          } else {
            document.getElementById('assetTenureValueInput').value = dur;
            document.getElementById('assetTenureUnitInput').value = 'Month(s)';
          }
          toggleAssetTenureUnit();
          document.getElementById('itemTenureInput').value = item.maturityDate || '';
        }
      } else {
        document.getElementById('itemNameInput').value = '';
        catSelect.value = cats[0];
        document.getElementById('itemPlanInput').value = '';
        document.getElementById('itemCurrencyInput').value = 'BDT';
        document.getElementById('itemAmountInput').value = '';
        document.getElementById('itemRateInput').value = '';
        document.getElementById('itemRateTypeInput').value = 'Fixed';
        document.getElementById('assetTenureValueInput').value = '';
        document.getElementById('assetTenureUnitInput').value = 'Month(s)';
        toggleAssetTenureUnit();
        document.getElementById('itemTenureInput').value = '';
      }

      document.getElementById('itemModal').classList.remove('hidden');
    }

    function toggleAssetTenureUnit() {
      const unit = document.getElementById('assetTenureUnitInput').value;
      const valInput = document.getElementById('assetTenureValueInput');
      if (unit === 'Flexible') {
        valInput.value = '';
        valInput.disabled = true;
        valInput.placeholder = 'Flexible';
      } else {
        valInput.disabled = false;
        valInput.placeholder = 'e.g., 12';
      }
    }

    async function handleItemSubmit(event) {
      event.preventDefault();
      const type = document.getElementById('itemTypeInput').value;
      const editId = document.getElementById('itemIdInput').value;
      const bankEntity = document.getElementById('itemNameInput').value.trim();
      const category = document.getElementById('itemCategoryInput').value;
      const description = document.getElementById('itemPlanInput').value.trim();
      const currency = document.getElementById('itemCurrencyInput').value || 'BDT';
      const amount = parseFloat(document.getElementById('itemAmountInput').value) || 0;
      const interestRate = parseFloat(document.getElementById('itemRateInput').value) || 0;
      const rateType = document.getElementById('itemRateTypeInput').value || 'Fixed';
      const tVal = document.getElementById('assetTenureValueInput').value.trim();
      const tUnit = document.getElementById('assetTenureUnitInput').value;
      const tenureDuration = tUnit === 'Flexible' ? 'Flexible' : (tVal ? `${tVal} ${tUnit}` : '');
      const maturityDate = document.getElementById('itemTenureInput').value.trim();

      const record = {
        id: editId || ((type === 'asset' ? 'ast_' : 'lia_') + Date.now()),
        bankEntity,
        category,
        description,
        currency,
        amount,
        interestRate,
        rateType,
        tenureDuration,
        maturityDate
      };

      const targetList = type === 'asset' ? appState.assets : appState.liabilities;
      if (editId) {
        const idx = targetList.findIndex(x => x.id === editId);
        if (idx !== -1) targetList[idx] = record;
      } else {
        targetList.push(record);
      }

      await saveState();
      closeModal('itemModal');
      renderAll();
      showToast(`${type === 'asset' ? 'Asset' : 'Liability'} saved successfully.`);
    }

    function deleteItem(type, id) {
      openConfirm('Delete Record', 'Are you sure you want to delete this entry?', async () => {
        if (type === 'asset') {
          appState.assets = appState.assets.filter(a => a.id !== id);
        } else {
          appState.liabilities = appState.liabilities.filter(l => l.id !== id);
        }
        await saveState();
        renderAll();
        showToast('Record deleted.', 'info');
      });
    }

    /* ===================================================================== */
    /* BANK LOANS & EMI SCHEDULE MANAGEMENT                                  */
    /* ===================================================================== */
    function renderBankLoansPage() {
      const loans = appState.bankLoans || [];
      let aggPrincipal = 0;
      let aggInterest = 0;
      loans.forEach(l => {
        const m = computeLoanMetrics(l);
        aggPrincipal += m.remainingPrincipal;
        aggInterest += m.remainingInterest;
      });
      document.getElementById('page4AggPrincipal').textContent = formatMoney(aggPrincipal);
      document.getElementById('page4AggInterest').textContent = formatMoney(aggInterest);

      const selectorPills = document.getElementById('bankLoanSelectorPills');
      const workspace = document.getElementById('activeBankLoanWorkspace');

      if (loans.length === 0) {
        selectorPills.innerHTML = '';
        workspace.innerHTML = `
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <p class="text-sm font-bold text-slate-700 dark:text-slate-200">No Bank Loans Added Yet</p>
            <p class="text-xs text-slate-400 max-w-md mx-auto">Click "+ Generate Bank Loan" to auto-calculate an amortization schedule or upload/enter your bank's custom EMI schedule.</p>
          </div>
        `;
        return;
      }

      if (!loans.some(l => l.id === appState.activeBankLoanId)) {
        appState.activeBankLoanId = loans[0].id;
      }

      selectorPills.innerHTML = loans.map(l => {
        const active = l.id === appState.activeBankLoanId;
        return `<button type="button" onclick="appState.activeBankLoanId='${escapeHtml(l.id)}'; saveState(); renderBankLoansPage();" class="px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
          active
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
        }">${escapeHtml(l.bankName)} — ${escapeHtml(l.loanProduct)}</button>`;
      }).join('');

      const activeLoan = loans.find(l => l.id === appState.activeBankLoanId);
      const metrics = computeLoanMetrics(activeLoan);

      workspace.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div class="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-slate-900 dark:text-white">${escapeHtml(activeLoan.bankName)} — ${escapeHtml(activeLoan.loanProduct)}</h3>
                <span class="text-xs font-bold ${getLiabilityTypeTextColor(activeLoan.liabilityType)}">${escapeHtml(activeLoan.liabilityType)}</span>
              </div>
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                ${activeLoan.accountNumber ? `<span>A/C: <strong class="text-slate-700 dark:text-slate-200">${escapeHtml(activeLoan.accountNumber)}</strong></span>` : ''}
                <span>Disbursed: <strong class="font-mono text-slate-700 dark:text-slate-200">${formatCurrencySpan('BDT')} ${formatMoney(activeLoan.disbursedAmount)}</strong></span>
                <span>Rate: <strong class="font-mono text-slate-700 dark:text-slate-200">${(Number(activeLoan.interestRate) || 0).toFixed(2)}%</strong></span>
                <span>Monthly EMI: <strong class="font-mono text-indigo-600 dark:text-indigo-400">${formatCurrencySpan('BDT')} ${formatMoney(activeLoan.monthlyEmi)}</strong></span>
                <span>Remaining Principal: <strong class="font-mono text-rose-600 dark:text-rose-400">${formatCurrencySpan('BDT')} ${formatMoney(metrics.remainingPrincipal)}</strong></span>
                <span>Progress: <strong>${metrics.paidCount}/${metrics.totalInstallments} Paid</strong></span>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="openEditLoanModal('${escapeHtml(activeLoan.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer">Edit Loan &amp; Schedule</button>
              <button type="button" onclick="deleteBankLoan('${escapeHtml(activeLoan.id)}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer">Delete Loan</button>
            </div>
          </div>

          <div class="overflow-x-auto max-h-[520px]">
            <table class="w-full text-left border-collapse">
              <thead class="sticky top-0 z-10">
                <tr class="bg-navy-900 text-white text-[11px] uppercase tracking-wider">
                  <th class="py-2.5 px-4 w-16 text-center">EMI #</th>
                  <th class="py-2.5 px-4">Installment Date</th>
                  <th class="py-2.5 px-4 text-right">Interest (<span class="currency-symbol">৳</span>)</th>
                  <th class="py-2.5 px-4 text-right">Principal (<span class="currency-symbol">৳</span>)</th>
                  <th class="py-2.5 px-4 text-center w-32">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                ${activeLoan.schedule.map((row, idx) => `
                  <tr class="${row.paid ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'}">
                    <td class="py-2.5 px-4 text-center font-mono font-bold text-slate-500">${row.installmentNo || idx + 1}</td>
                    <td class="py-2.5 px-4 font-medium">${escapeHtml(row.date || '—')}</td>
                    <td class="py-2.5 px-4 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">${formatMoney(row.interest)}</td>
                    <td class="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-100">${formatMoney(row.principal)}</td>
                    <td class="py-2.5 px-4 text-center">
                      <button type="button" onclick="toggleInstallmentPaid('${escapeHtml(activeLoan.id)}', ${idx})" class="px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        row.paid
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }">${row.paid ? 'Paid ✓' : 'Unpaid'}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    async function toggleInstallmentPaid(loanId, rowIdx) {
      const loan = (appState.bankLoans || []).find(l => l.id === loanId);
      if (!loan || !loan.schedule[rowIdx]) return;
      loan.schedule[rowIdx].paid = !loan.schedule[rowIdx].paid;
      await saveState();
      renderAll();
    }

    function deleteBankLoan(loanId) {
      openConfirm('Delete Bank Loan', 'Remove this bank loan and its entire EMI schedule?', async () => {
        appState.bankLoans = appState.bankLoans.filter(l => l.id !== loanId);
        if (appState.activeBankLoanId === loanId) {
          appState.activeBankLoanId = appState.bankLoans.length ? appState.bankLoans[0].id : null;
        }
        await saveState();
        renderAll();
        showToast('Bank loan deleted.', 'info');
      });
    }

    function computeReducingBalanceSchedule(principal, annualRate, months, startDateStr, overrideEmi = 0) {
      const P = Number(principal) || 0;
      const n = Math.max(1, parseInt(months, 10) || 1);
      const r = (Number(annualRate) || 0) / 100 / 12;

      let emi = Number(overrideEmi) || 0;
      if (emi <= 0) {
        if (r > 0) {
          const factor = Math.pow(1 + r, n);
          emi = (P * r * factor) / (factor - 1);
        } else {
          emi = P / n;
        }
      }

      const startParsed = parseFlexibleDate(startDateStr) || new Date();
      let balance = P;
      const rows = [];

      for (let i = 0; i < n; i++) {
        const dt = new Date(startParsed.getFullYear(), startParsed.getMonth() + i, startParsed.getDate());
        const interest = r > 0 ? balance * r : 0;
        let prin = emi - interest;
        if (i === n - 1 || prin > balance) {
          prin = Math.max(0, balance);
        }
        balance = Math.max(0, balance - prin);
        rows.push({
          installmentNo: i + 1,
          date: formatLongDate(dt),
          emi: Number((prin + interest).toFixed(2)),
          interest: Number(interest.toFixed(2)),
          principal: Number(prin.toFixed(2)),
          paid: false
        });
      }

      return { emi: Number(emi.toFixed(2)), schedule: rows };
    }

    function previewCalculatedEmi() {
      const P = parseFloat(document.getElementById('blFormDisbursed').value) || 0;
      const n = parseInt(document.getElementById('blFormTenure').value, 10) || 0;
      const rate = parseFloat(document.getElementById('blFormRate').value) || 0;
      const hint = document.getElementById('blFormEmiHint');
      if (P > 0 && n > 0) {
        const { emi } = computeReducingBalanceSchedule(P, rate, n, '');
        hint.textContent = `Estimated Monthly EMI: ৳ ${formatMoney(emi)} across ${n} months.`;
      } else {
        hint.textContent = 'Enter Disbursed Amount, Tenure, and Interest Rate above to auto-calculate EMI schedule.';
      }
    }

    function setBankLoanScheduleMode(mode) {
      document.getElementById('blScheduleEntryMode').value = mode;
      const btnAuto = document.getElementById('blModeBtnAuto');
      const btnCustom = document.getElementById('blModeBtnCustom');
      const panelAuto = document.getElementById('blAutoSchedulePanel');
      const panelCustom = document.getElementById('blCustomSchedulePanel');

      if (mode === 'auto') {
        btnAuto.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-indigo-600 text-white border-indigo-500 shadow-xs';
        btnCustom.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
        panelAuto.classList.remove('hidden');
        panelCustom.classList.add('hidden');
      } else {
        btnCustom.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-indigo-600 text-white border-indigo-500 shadow-xs';
        btnAuto.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
        panelCustom.classList.remove('hidden');
        panelAuto.classList.add('hidden');
        renderManualScheduleEditorRows();
      }
    }

    function setBankLoanCustomSubTab(tab) {
      const btnExcel = document.getElementById('blCustomSubTabExcel');
      const btnManual = document.getElementById('blCustomSubTabManual');
      const boxExcel = document.getElementById('blCustomExcelBox');
      const boxManual = document.getElementById('blCustomManualBox');

      if (tab === 'excel') {
        btnExcel.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white cursor-pointer';
        btnManual.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer';
        boxExcel.classList.remove('hidden');
        boxManual.classList.remove('hidden');
      } else {
        btnManual.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white cursor-pointer';
        btnExcel.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer';
        boxExcel.classList.add('hidden');
        boxManual.classList.remove('hidden');
      }
    }

    function renderManualScheduleEditorRows() {
      const tbody = document.getElementById('blManualScheduleRowsBody');
      const countLabel = document.getElementById('blManualRowCountLabel');
      if (countLabel) countLabel.textContent = modalCustomScheduleRows.length;
      if (!tbody) return;

      if (modalCustomScheduleRows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="py-5 px-3 text-center text-slate-400">No rows yet. Click "+ Add Row", "Prefill From Terms", or upload an Excel/CSV file.</td></tr>`;
        return;
      }

      tbody.innerHTML = modalCustomScheduleRows.map((r, idx) => `
        <tr>
          <td class="py-1.5 px-2 text-center font-mono text-slate-400">${idx + 1}</td>
          <td class="py-1.5 px-2">
            <input type="text" value="${escapeHtml(r.date || '')}" onchange="modalCustomScheduleRows[${idx}].date=this.value" class="w-full px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${Number(r.emi) || 0}" onchange="modalCustomScheduleRows[${idx}].emi=parseFloat(this.value)||0" class="w-full px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono" />
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${Number(r.interest) || 0}" onchange="modalCustomScheduleRows[${idx}].interest=parseFloat(this.value)||0" class="w-full px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono" />
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${Number(r.principal) || 0}" onchange="modalCustomScheduleRows[${idx}].principal=parseFloat(this.value)||0" class="w-full px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono" />
          </td>
          <td class="py-1.5 px-2 text-center">
            <button type="button" onclick="modalCustomScheduleRows[${idx}].paid=!modalCustomScheduleRows[${idx}].paid; renderManualScheduleEditorRows();" class="px-2 py-0.5 rounded font-bold cursor-pointer ${r.paid ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'}">${r.paid ? 'Paid' : 'Unpaid'}</button>
          </td>
          <td class="py-1.5 px-2 text-center">
            <button type="button" onclick="modalCustomScheduleRows.splice(${idx},1); renderManualScheduleEditorRows();" class="text-rose-500 font-bold cursor-pointer">✕</button>
          </td>
        </tr>
      `).join('');
    }

    function addManualScheduleRow() {
      const nextNo = modalCustomScheduleRows.length + 1;
      const defaultEmi = parseFloat(document.getElementById('blFormEmi').value) || 0;
      modalCustomScheduleRows.push({
        installmentNo: nextNo,
        date: '',
        emi: defaultEmi,
        interest: 0,
        principal: defaultEmi,
        paid: false
      });
      renderManualScheduleEditorRows();
    }

    function prefillManualScheduleFromTerms() {
      const P = parseFloat(document.getElementById('blFormDisbursed').value) || 0;
      const n = parseInt(document.getElementById('blFormTenure').value, 10) || 12;
      const rate = parseFloat(document.getElementById('blFormRate').value) || 0;
      const start = document.getElementById('blFormStartDate').value.trim();
      const overrideEmi = parseFloat(document.getElementById('blFormEmi').value) || 0;
      const { schedule } = computeReducingBalanceSchedule(P, rate, n, start, overrideEmi);
      modalCustomScheduleRows = schedule;
      renderManualScheduleEditorRows();
    }

    function clearUploadedBankLoanExcel() {
      modalCustomScheduleRows = [];
      document.getElementById('blExcelFileInput').value = '';
      document.getElementById('blExcelStatusText').textContent = 'No file uploaded yet';
      document.getElementById('blClearExcelBtn').classList.add('hidden');
      renderManualScheduleEditorRows();
    }

    function downloadSampleEmiExcel() {
      if (typeof XLSX === 'undefined') return;
      const sample = [
        { InstallmentNo: 1, Date: '25 December 2026', EMI: 23790.00, Interest: 9583.33, Principal: 14206.67, Status: 'Unpaid' },
        { InstallmentNo: 2, Date: '25 January 2027', EMI: 23790.00, Interest: 9447.18, Principal: 14342.82, Status: 'Unpaid' }
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'EMI_Schedule');
      XLSX.writeFile(wb, 'Finance360_EMI_Schedule_Template.xlsx');
    }

    function handleBankLoanExcelUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file || typeof XLSX === 'undefined') return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(sheet);
          modalCustomScheduleRows = rows.map((r, i) => ({
            installmentNo: Number(r.InstallmentNo || r['EMI #'] || (i + 1)),
            date: String(r.Date || r['Installment Date'] || ''),
            emi: Number(r.EMI || r.Installment || 0),
            interest: Number(r.Interest || 0),
            principal: Number(r.Principal || 0),
            paid: String(r.Status || '').toLowerCase() === 'paid'
          }));
          document.getElementById('blExcelStatusText').textContent = `${file.name} (${modalCustomScheduleRows.length} rows)`;
          document.getElementById('blClearExcelBtn').classList.remove('hidden');
          renderManualScheduleEditorRows();
          showToast(`Loaded ${modalCustomScheduleRows.length} EMI rows from Excel.`);
        } catch (err) {
          showToast('Could not parse Excel/CSV file.', 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    }

    function openNewLoanGeneratorModal() {
      document.getElementById('bankLoanModalTitle').textContent = 'Add Bank Loan & EMI Schedule';
      document.getElementById('blFormMode').value = 'create';
      document.getElementById('blFormEditId').value = '';
      document.getElementById('blFormTitle').value = '';
      document.getElementById('blFormCustomer').value = '';
      document.getElementById('blFormLiabilityType').value = 'Personal Loan';
      document.getElementById('blFormAccount').value = '';
      document.getElementById('blFormDisbursed').value = '';
      document.getElementById('blFormTenure').value = '';
      document.getElementById('blFormRate').value = '';
      document.getElementById('blFormStartDate').value = '';
      document.getElementById('blFormEmi').value = '';
      modalCustomScheduleRows = [];
      clearUploadedBankLoanExcel();
      setBankLoanScheduleMode('auto');
      previewCalculatedEmi();
      document.getElementById('bankLoanModal').classList.remove('hidden');
    }

    function openEditLoanModal(loanId) {
      const loan = (appState.bankLoans || []).find(l => l.id === loanId);
      if (!loan) return;
      document.getElementById('bankLoanModalTitle').textContent = 'Edit Bank Loan & EMI Schedule';
      document.getElementById('blFormMode').value = 'edit';
      document.getElementById('blFormEditId').value = loan.id;
      document.getElementById('blFormTitle').value = loan.bankName || '';
      document.getElementById('blFormCustomer').value = loan.loanProduct || '';
      document.getElementById('blFormLiabilityType').value = loan.liabilityType || 'Personal Loan';
      document.getElementById('blFormAccount').value = loan.accountNumber || '';
      document.getElementById('blFormDisbursed').value = loan.disbursedAmount || '';
      document.getElementById('blFormTenure').value = loan.tenureMonths || '';
      document.getElementById('blFormRate').value = loan.interestRate || '';
      document.getElementById('blFormStartDate').value = loan.startDate || '';
      document.getElementById('blFormEmi').value = loan.monthlyEmi || '';

      modalCustomScheduleRows = (loan.schedule || []).map((r, i) => ({
        installmentNo: r.installmentNo || (i + 1),
        date: r.date || '',
        emi: Number(r.emi) || 0,
        interest: Number(r.interest) || 0,
        principal: Number(r.principal) || 0,
        paid: Boolean(r.paid)
      }));

      setBankLoanScheduleMode('custom');
      setBankLoanCustomSubTab('manual');
      document.getElementById('bankLoanModal').classList.remove('hidden');
    }

    async function handleBankLoanModalSubmit(event) {
      event.preventDefault();
      const mode = document.getElementById('blFormMode').value;
      const editId = document.getElementById('blFormEditId').value;
      const entryMode = document.getElementById('blScheduleEntryMode').value;

      const bankName = document.getElementById('blFormTitle').value.trim();
      const loanProduct = document.getElementById('blFormCustomer').value.trim() || 'Personal Loan';
      const liabilityType = document.getElementById('blFormLiabilityType').value || 'Personal Loan';
      const accountNumber = document.getElementById('blFormAccount').value.trim();
      const disbursedAmount = parseFloat(document.getElementById('blFormDisbursed').value) || 0;
      const tenureMonths = parseInt(document.getElementById('blFormTenure').value, 10) || 12;
      const interestRate = parseFloat(document.getElementById('blFormRate').value) || 0;
      const startDate = document.getElementById('blFormStartDate').value.trim();
      const inputEmi = parseFloat(document.getElementById('blFormEmi').value) || 0;

      let finalSchedule = [];
      let finalEmi = inputEmi;

      if (entryMode === 'auto') {
        const calc = computeReducingBalanceSchedule(disbursedAmount, interestRate, tenureMonths, startDate, inputEmi);
        finalSchedule = calc.schedule;
        finalEmi = calc.emi;
      } else {
        if (modalCustomScheduleRows.length === 0) {
          showToast('Please add or upload at least one schedule row in Custom Entry mode.', 'error');
          return;
        }
        finalSchedule = modalCustomScheduleRows.map((r, idx) => ({
          installmentNo: idx + 1,
          date: r.date || '',
          emi: Number(r.emi) || 0,
          interest: Number(r.interest) || 0,
          principal: Number(r.principal) || 0,
          paid: Boolean(r.paid)
        }));
        if (finalEmi <= 0 && finalSchedule.length > 0) {
          finalEmi = finalSchedule[0].emi || (finalSchedule[0].principal + finalSchedule[0].interest);
        }
      }

      const loanRecord = {
        id: editId || ('bl_' + Date.now()),
        bankName,
        loanProduct,
        liabilityType,
        accountNumber,
        disbursedAmount,
        tenureMonths: finalSchedule.length,
        interestRate,
        startDate,
        monthlyEmi: finalEmi,
        schedule: finalSchedule
      };

      if (mode === 'edit' && editId) {
        const idx = appState.bankLoans.findIndex(l => l.id === editId);
        if (idx !== -1) appState.bankLoans[idx] = loanRecord;
      } else {
        appState.bankLoans.push(loanRecord);
        appState.activeBankLoanId = loanRecord.id;
      }

      await saveState();
      closeModal('bankLoanModal');
      renderAll();
      showToast('Bank loan schedule saved.');
    }

    /* ===================================================================== */
    /* NON-BANK LIABILITIES (PERSONAL LENDERS)                               */
    /* ===================================================================== */
    function renderNonBankLendersPage() {
      const lenders = appState.nonBankLenders || [];
      let totalBorrowed = 0;
      let totalPaid = 0;
      let totalDue = 0;

      lenders.forEach(n => {
        const borrowed = Number(n.borrowedAmount) || 0;
        const paid = (n.installments || []).reduce((s, ins) => s + (Number(ins.amount) || 0), 0);
        const due = Math.max(0, borrowed - paid);
        totalBorrowed += borrowed;
        totalPaid += paid;
        totalDue += due;
      });

      document.getElementById('nblTotalBorrowed').textContent = formatMoney(totalBorrowed);
      document.getElementById('nblTotalPaid').textContent = formatMoney(totalPaid);
      document.getElementById('nblTotalDue').textContent = formatMoney(totalDue);

      const tbody = document.getElementById('nonBankLendersTableBody');
      if (lenders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-8 px-4 text-center text-xs text-slate-400">No personal lenders recorded. Click "+ Add New Lender" to track borrowings.</td></tr>`;
        return;
      }

      tbody.innerHTML = lenders.map(n => {
        const borrowed = Number(n.borrowedAmount) || 0;
        const installments = n.installments || [];
        const paid = installments.reduce((s, ins) => s + (Number(ins.amount) || 0), 0);
        const due = Math.max(0, borrowed - paid);
        const rowSpan = Math.max(1, installments.length);

        const firstIns = installments[0] || null;
        let rowsHtml = `
          <tr class="border-t border-slate-200 dark:border-slate-800 text-xs align-top">
            <td rowspan="${rowSpan}" class="py-3 px-3">
              <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(n.name)}</div>
              <input type="text" value="${escapeHtml(n.tenureRemarks || '')}" placeholder="Tenure / Remarks..." onchange="updateLenderRemarks('${escapeHtml(n.id)}', this.value)" class="mt-1.5 w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]" />
              <button type="button" onclick="addLenderInstallmentPrompt('${escapeHtml(n.id)}')" class="mt-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer">+ Record Payment</button>
            </td>
            <td rowspan="${rowSpan}" class="py-3 px-3 text-right font-mono tabular-nums font-bold">${formatMoney(borrowed)}</td>
            <td rowspan="${rowSpan}" class="py-3 px-3 text-center text-slate-500">${escapeHtml(n.borrowingDate || '—')}</td>
            <td rowspan="${rowSpan}" class="py-3 px-3 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">${formatMoney(due)}</td>
            <td class="py-3 px-3 text-center text-slate-500">${firstIns ? escapeHtml(firstIns.date || '—') : '—'}</td>
            <td class="py-3 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">${firstIns ? formatMoney(firstIns.amount) : '0.00'}</td>
            <td class="py-3 px-3 text-slate-500">${firstIns ? escapeHtml(firstIns.remarks || '—') : 'No payments yet'}</td>
            <td rowspan="${rowSpan}" class="py-3 px-3 text-center">
              <button type="button" onclick="deleteNonBankLender('${escapeHtml(n.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer">Delete</button>
            </td>
          </tr>
        `;

        for (let i = 1; i < installments.length; i++) {
          const ins = installments[i];
          rowsHtml += `
            <tr class="border-t border-slate-100 dark:border-slate-800/70 text-xs">
              <td class="py-2.5 px-3 text-center text-slate-500">${escapeHtml(ins.date || '—')}</td>
              <td class="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">${formatMoney(ins.amount)}</td>
              <td class="py-2.5 px-3 text-slate-500">${escapeHtml(ins.remarks || '—')}</td>
            </tr>
          `;
        }

        return rowsHtml;
      }).join('');
    }

    function openNewLenderModal() {
      document.getElementById('nblFormName').value = '';
      document.getElementById('nblFormAmount').value = '';
      document.getElementById('nblFormDate').value = '';
      document.getElementById('nblFormTenureRemarks').value = '';
      document.getElementById('newLenderModal').classList.remove('hidden');
    }

    async function handleNewLenderSubmit(event) {
      event.preventDefault();
      const name = document.getElementById('nblFormName').value.trim();
      const borrowedAmount = parseFloat(document.getElementById('nblFormAmount').value) || 0;
      const borrowingDate = document.getElementById('nblFormDate').value.trim();
      const tenureRemarks = document.getElementById('nblFormTenureRemarks').value.trim();

      appState.nonBankLenders.push({
        id: 'nbl_' + Date.now(),
        name,
        borrowedAmount,
        borrowingDate,
        tenureRemarks,
        installments: []
      });

      await saveState();
      closeModal('newLenderModal');
      renderAll();
      showToast('Personal lender added.');
    }

    async function updateLenderRemarks(lenderId, value) {
      const lender = (appState.nonBankLenders || []).find(n => n.id === lenderId);
      if (!lender) return;
      lender.tenureRemarks = value.trim();
      await saveState();
      renderDashboardPage();
      renderLiabilitiesPage();
    }

    async function addLenderInstallmentPrompt(lenderId) {
      const lender = (appState.nonBankLenders || []).find(n => n.id === lenderId);
      if (!lender) return;
      const paidSoFar = (lender.installments || []).reduce((s, ins) => s + (Number(ins.amount) || 0), 0);
      const remaining = Math.max(0, (Number(lender.borrowedAmount) || 0) - paidSoFar);
      if (remaining <= 0) {
        showToast('This lender balance is already fully repaid.', 'info');
        return;
      }
      lender.installments.push({
        id: 'ins_' + Date.now(),
        date: appState.asOnDate || formatLongDate(new Date()),
        amount: remaining,
        remarks: 'Repayment settled'
      });
      await saveState();
      renderAll();
      showToast(`Recorded repayment of ৳ ${formatMoney(remaining)} for ${lender.name}.`);
    }

    function deleteNonBankLender(lenderId) {
      openConfirm('Delete Personal Lender', 'Remove this lender record?', async () => {
        appState.nonBankLenders = appState.nonBankLenders.filter(n => n.id !== lenderId);
        await saveState();
        renderAll();
        showToast('Lender deleted.', 'info');
      });
    }

    /* ===================================================================== */
    /* SETTINGS MODALS: FX RATES & STATEMENT DATE                            */
    /* ===================================================================== */
    function openFxModal() {
      const rates = getFxRates();
      document.getElementById('fxUsdInput').value = rates.USD;
      document.getElementById('fxGbpInput').value = rates.GBP;
      document.getElementById('fxEurInput').value = rates.EUR;
      document.getElementById('fxSgdInput').value = rates.SGD;
      document.getElementById('fxMyrInput').value = rates.MYR;
      document.getElementById('fxThbInput').value = rates.THB;
      document.getElementById('fxIdrInput').value = rates.IDR;
      document.getElementById('fxNprInput').value = rates.NPR;
      document.getElementById('fxCnyInput').value = rates.CNY;
      document.getElementById('fxJpyInput').value = rates.JPY;
      document.getElementById('fxCadInput').value = rates.CAD;
      document.getElementById('fxInrInput').value = rates.INR;
      document.getElementById('fxModal').classList.remove('hidden');
    }

    async function handleFxSubmit(event) {
      event.preventDefault();
      appState.fxRatesToBDT = {
        BDT: 1.0,
        USD: parseFloat(document.getElementById('fxUsdInput').value) || DEFAULT_FX_RATES.USD,
        GBP: parseFloat(document.getElementById('fxGbpInput').value) || DEFAULT_FX_RATES.GBP,
        EUR: parseFloat(document.getElementById('fxEurInput').value) || DEFAULT_FX_RATES.EUR,
        SGD: parseFloat(document.getElementById('fxSgdInput').value) || DEFAULT_FX_RATES.SGD,
        MYR: parseFloat(document.getElementById('fxMyrInput').value) || DEFAULT_FX_RATES.MYR,
        THB: parseFloat(document.getElementById('fxThbInput').value) || DEFAULT_FX_RATES.THB,
        IDR: parseFloat(document.getElementById('fxIdrInput').value) || DEFAULT_FX_RATES.IDR,
        NPR: parseFloat(document.getElementById('fxNprInput').value) || DEFAULT_FX_RATES.NPR,
        CNY: parseFloat(document.getElementById('fxCnyInput').value) || DEFAULT_FX_RATES.CNY,
        JPY: parseFloat(document.getElementById('fxJpyInput').value) || DEFAULT_FX_RATES.JPY,
        CAD: parseFloat(document.getElementById('fxCadInput').value) || DEFAULT_FX_RATES.CAD,
        INR: parseFloat(document.getElementById('fxInrInput').value) || DEFAULT_FX_RATES.INR
      };
      await saveState();
      closeModal('fxModal');
      renderAll();
      showToast('Exchange rates updated.');
    }

    function openDateModal() {
      document.getElementById('asOnDateInput').value = appState.asOnDate || '02 December 2026';
      document.getElementById('dateModal').classList.remove('hidden');
    }

    async function handleDateSubmit(event) {
      event.preventDefault();
      const val = document.getElementById('asOnDateInput').value.trim();
      if (val) {
        appState.asOnDate = val;
        await saveState();
        updateStatementDateLabels();
        showToast(`Statement date updated to "${val}".`);
      }
      closeModal('dateModal');
    }

    /* ===================================================================== */
    /* CUSTOM HYBRID CALENDAR POPOVER                                        */
    /* ===================================================================== */
    const MONTH_NAMES = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    function formatLongDate(dateObj) {
      const d = String(dateObj.getDate()).padStart(2, '0');
      const m = MONTH_NAMES[dateObj.getMonth()];
      const y = dateObj.getFullYear();
      return `${d} ${m} ${y}`;
    }

    function parseFlexibleDate(str) {
      if (!str) return null;
      const clean = String(str).trim();
      const parsed = new Date(clean);
      if (!isNaN(parsed.getTime())) return parsed;
      return null;
    }

    function openHybridDatePicker(targetInputId, formatType, triggerBtn) {
      activeCalendarTargetId = targetInputId;
      activeCalendarFormat = formatType || 'long';
      const inputEl = document.getElementById(targetInputId);
      const existing = inputEl ? parseFlexibleDate(inputEl.value) : null;
      const baseDate = existing || new Date();
      calendarViewYear = baseDate.getFullYear();
      calendarViewMonth = baseDate.getMonth();

      const monthSel = document.getElementById('calMonthSelect');
      monthSel.innerHTML = MONTH_NAMES.map((m, idx) => `<option value="${idx}" ${idx === calendarViewMonth ? 'selected' : ''}>${m}</option>`).join('');

      const yearSel = document.getElementById('calYearSelect');
      let yearsHtml = '';
      for (let y = 2015; y <= 2050; y++) {
        yearsHtml += `<option value="${y}" ${y === calendarViewYear ? 'selected' : ''}>${y}</option>`;
      }
      yearSel.innerHTML = yearsHtml;

      renderCustomCalendarDays();

      const pop = document.getElementById('customCalendarPopover');
      pop.classList.remove('hidden');
      if (triggerBtn) {
        const rect = triggerBtn.getBoundingClientRect();
        const top = Math.min(window.innerHeight - 310, rect.bottom + 6);
        const left = Math.max(12, Math.min(window.innerWidth - 300, rect.right - 280));
        pop.style.top = `${top}px`;
        pop.style.left = `${left}px`;
      }
    }

    function shiftCustomCalendarMonth(delta) {
      calendarViewMonth += delta;
      if (calendarViewMonth < 0) {
        calendarViewMonth = 11;
        calendarViewYear -= 1;
      } else if (calendarViewMonth > 11) {
        calendarViewMonth = 0;
        calendarViewYear += 1;
      }
      document.getElementById('calMonthSelect').value = calendarViewMonth;
      document.getElementById('calYearSelect').value = calendarViewYear;
      renderCustomCalendarDays();
    }

    function updateCustomCalendarFromSelects() {
      calendarViewMonth = parseInt(document.getElementById('calMonthSelect').value, 10);
      calendarViewYear = parseInt(document.getElementById('calYearSelect').value, 10);
      renderCustomCalendarDays();
    }

    function renderCustomCalendarDays() {
      const grid = document.getElementById('customCalendarDaysGrid');
      const firstDay = new Date(calendarViewYear, calendarViewMonth, 1).getDay();
      const daysInMonth = new Date(calendarViewYear, calendarViewMonth + 1, 0).getDate();
      let html = '';
      for (let i = 0; i < firstDay; i++) {
        html += `<div></div>`;
      }
      for (let d = 1; d <= daysInMonth; d++) {
        html += `<button type="button" onclick="pickCustomCalendarDay(${d})" class="py-1.5 rounded-lg hover:bg-emerald-500 hover:text-white font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">${d}</button>`;
      }
      grid.innerHTML = html;
    }

    function pickCustomCalendarDay(day) {
      const dt = new Date(calendarViewYear, calendarViewMonth, day);
      const inputEl = document.getElementById(activeCalendarTargetId);
      if (inputEl) {
        inputEl.value = formatLongDate(dt);
      }
      closeCustomCalendar();
    }

    function selectCustomCalendarToday() {
      const now = new Date();
      const inputEl = document.getElementById(activeCalendarTargetId);
      if (inputEl) {
        inputEl.value = formatLongDate(now);
      }
      closeCustomCalendar();
    }

    function closeCustomCalendar() {
      const pop = document.getElementById('customCalendarPopover');
      if (pop) pop.classList.add('hidden');
    }

    /* ===================================================================== */
    /* EXPORTS, IMPORTS, RESET & INITIALIZATION                              */
    /* ===================================================================== */
    function triggerDownloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    function exportHTML() {
      toggleDataMenu();
      syncEmbeddedPayload();
      const docClone = document.documentElement.cloneNode(true);
      const clonePayload = docClone.querySelector('#embeddedDatabasePayload');
      if (clonePayload) {
        clonePayload.textContent = '\n' + JSON.stringify(appState, null, 2) + '\n  ';
      }
      const htmlContent = '<!DOCTYPE html>\n' + docClone.outerHTML;
      triggerDownloadBlob(new Blob([htmlContent], { type: 'text/html;charset=utf-8' }), 'index.html');
      showToast('Standalone index.html exported with all saved data.');
    }

    async function exportWebsiteProjectZip() {
      toggleDataMenu();
      if (typeof JSZip === 'undefined') {
        showToast('ZIP library unavailable.', 'error');
        return;
      }
      syncEmbeddedPayload();

      // 1. Extract CSS from <style> tags into standalone styles.css
      const styleTags = Array.from(document.querySelectorAll('head style'));
      const extractedCss = styleTags.map(s => s.textContent.trim()).join('\n\n') + '\n';

      // 2. Extract main application JS into standalone app.js (which also loads database.json if localStorage is empty)
      const allScripts = Array.from(document.querySelectorAll('body script'));
      const mainAppScript = allScripts.find(s => !s.id && s.textContent.includes('STORAGE_KEY'));
      let extractedJs = mainAppScript ? mainAppScript.textContent.trim() : '';

      // Enhance loadStateWithPersistence in exported app.js to fetch ./database.json when deployed on Vercel/GitHub
      const fetchJsonBootstrap = `
    async function fetchInitialDatabaseJson() {
      try {
        const res = await fetch('./database.json', { cache: 'no-store' });
        if (res.ok) return await res.json();
      } catch (e) {}
      return null;
    }
`;
      extractedJs = extractedJs.replace(
        'async function loadStateWithPersistence() {',
        fetchJsonBootstrap + '\n    async function loadStateWithPersistence() {'
      ).replace(
        'if (!loaded) {\n        loaded = DEFAULT_STATE;\n      }',
        'if (!loaded) {\n        loaded = (await fetchInitialDatabaseJson()) || DEFAULT_STATE;\n      }'
      );

      // 3. Build clean index.html linking styles.css, database.json, and app.js
      const docClone = document.documentElement.cloneNode(true);
      docClone.querySelectorAll('head style').forEach(el => el.remove());

      const linkCss = document.createElement('link');
      linkCss.setAttribute('rel', 'stylesheet');
      linkCss.setAttribute('href', './styles.css');
      docClone.querySelector('head').appendChild(linkCss);

      const clonePayload = docClone.querySelector('#embeddedDatabasePayload');
      if (clonePayload) {
        clonePayload.textContent = '\n' + JSON.stringify(appState, null, 2) + '\n  ';
      }

      docClone.querySelectorAll('body script').forEach(s => {
        if (!s.id && s.textContent.includes('STORAGE_KEY')) {
          s.remove();
        }
      });

      const appScriptTag = document.createElement('script');
      appScriptTag.setAttribute('src', './app.js');
      docClone.querySelector('body').appendChild(appScriptTag);

      const cleanIndexHtml = '<!DOCTYPE html>\n' + docClone.outerHTML;
      const databaseJsonStr = JSON.stringify(appState, null, 2) + '\n';
      const vercelJsonStr = JSON.stringify({
        cleanUrls: true,
        trailingSlash: false,
        headers: [
          {
            source: '/database.json',
            headers: [{ key: 'Cache-Control', value: 'no-store' }]
          }
        ]
      }, null, 2) + '\n';
      const readmeMd = [
        '# Finance360° — Personal Asset & Liability Balance Sheet',
        '',
        '## Project Structure (GitHub & Vercel Ready)',
        '- `index.html` — Main responsive UI markup',
        '- `styles.css` — Custom styling, typography, and animations',
        '- `app.js` — Interactive ledger, charts, EMI calculator, and persistent storage engine',
        '- `database.json` — Portable JSON database snapshot loaded automatically on first visit',
        '- `vercel.json` — Vercel static hosting configuration',
        '',
        '## Deployment',
        '1. Push all files (`index.html`, `styles.css`, `app.js`, `database.json`, `vercel.json`) to a GitHub repository.',
        '2. Import the repository into Vercel (Framework Preset: **Other**, Build Command: *none*, Output Directory: `.`).',
        '3. Every edit you make in the browser is saved automatically to `localStorage` & `IndexedDB`, and you can export an updated `database.json` anytime from **Settings**.'
      ].join('\n') + '\n';

      const zip = new JSZip();
      zip.file('index.html', cleanIndexHtml);
      zip.file('styles.css', extractedCss);
      zip.file('app.js', extractedJs + '\n');
      zip.file('database.json', databaseJsonStr);
      zip.file('vercel.json', vercelJsonStr);
      zip.file('README.md', readmeMd);

      const blob = await zip.generateAsync({ type: 'blob' });
      triggerDownloadBlob(blob, 'Finance360_GitHub_Vercel.zip');
      showToast('Exported ZIP with index.html, styles.css, app.js, database.json & vercel.json.');
    }

    function downloadDatabaseExcel() {
      toggleDataMenu();
      if (typeof XLSX === 'undefined') return;
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(getConsolidatedAssets()), 'Assets');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(getConsolidatedLiabilities()), 'Liabilities');
      XLSX.writeFile(wb, 'Finance360_Workbook.xlsx');
      showToast('Excel workbook exported.');
    }

    function downloadDatabaseJson() {
      toggleDataMenu();
      triggerDownloadBlob(new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' }), 'Finance360_Database.json');
      showToast('JSON database exported.');
    }

    function handleImportDatabaseJson(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          appState = normalizeState(parsed);
          await saveState();
          toggleDataMenu();
          renderNavigationTabs();
          switchPage(appState.activePageId || 'dashboard');
          showToast('Database JSON imported and saved permanently.');
        } catch (err) {
          showToast('Invalid JSON database file.', 'error');
        } finally {
          event.target.value = '';
        }
      };
      reader.readAsText(file);
    }

    function requestResetData() {
      toggleDataMenu();
      openConfirm('Reset to Default', 'This will clear all current Assets, Liabilities, Bank Loans, and Lenders back to 0.00. Continue?', async () => {
        appState = normalizeState(DEFAULT_STATE);
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(BACKUP_STORAGE_KEY);
          LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
        } catch (e) {}
        await saveState();
        renderAll();
        showToast('All data cleared and reset to 0.00.', 'info');
      });
    }

    document.addEventListener('click', (e) => {
      const menuWrapper = document.getElementById('dataMenuWrapper');
      const dropdown = document.getElementById('dataMenuDropdown');
      if (menuWrapper && dropdown && !menuWrapper.contains(e.target)) {
        dropdown.classList.add('hidden');
      }
      const calPop = document.getElementById('customCalendarPopover');
      if (calPop && !calPop.classList.contains('hidden') && !calPop.contains(e.target) && !e.target.closest('button[onclick*="openHybridDatePicker"]')) {
        calPop.classList.add('hidden');
      }
    });

    window.addEventListener('beforeunload', () => {
      try {
        if (appState) {
          const serialized = JSON.stringify(appState);
          localStorage.setItem(STORAGE_KEY, serialized);
          localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
        }
      } catch (e) {}
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && appState) {
        saveState();
      }
    });

    window.addEventListener('DOMContentLoaded', async () => {
      try {
        const savedTheme = localStorage.getItem('finance360_theme');
        if (savedTheme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
      updateThemeIcons();

      await loadStateWithPersistence();
      renderNavigationTabs();
      switchPage(appState.activePageId || 'dashboard');
    });
