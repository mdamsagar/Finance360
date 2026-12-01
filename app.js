/* Finance360° Application Logic & Database Engine */

    const STORAGE_KEY = 'finledger_pro_v7_uploaded_data';
    const IDB_NAME = 'Finance360EmbeddedDB';
    const IDB_STORE = 'workbook_store';
    const IDB_RECORD_KEY = 'primary_state';
    const LEGACY_STORAGE_KEYS = [
      'finledger_pro_v6_clean_data',
      'finledger_pro_v5_data',
      'finledger_pro_v4_data',
      'finledger_pro_v3_data',
      'finledger_pro_v2_data',
      'finledger_pro_data'
    ];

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
      'Personal Loan',
      'Home Loan',
      'Auto Loan',
      'Credit Card',
      'Lending',
      'Other'
    ];

    const ASSET_TYPE_TEXT_COLORS = {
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
      'Share': 'text-rose-600 dark:text-rose-400',
      'Crypto': 'text-yellow-600 dark:text-yellow-400',
      'Personal Lending': 'text-lime-600 dark:text-lime-400',
      'Cash': 'text-green-600 dark:text-green-400',
      'Other': 'text-slate-600 dark:text-slate-400'
    };

    const LIABILITY_TYPE_TEXT_COLORS = {
      'Personal Loan': 'text-indigo-600 dark:text-indigo-400',
      'Home Loan': 'text-purple-600 dark:text-purple-400',
      'Auto Loan': 'text-cyan-600 dark:text-cyan-400',
      'Credit Card': 'text-rose-600 dark:text-rose-400',
      'Lending': 'text-amber-600 dark:text-amber-400',
      'Other': 'text-orange-600 dark:text-orange-400'
    };

    // Asset Group Ordering: 1. Bank Assets -> 2. Govt Assets -> 3. Investment -> 4. Others
    const ASSET_CATEGORY_PRIORITY = {
      'Fixed Deposit Receipt': 1,
      'Deposit Pension Scheme': 2,
      'Savings Account': 3,
      'Current Account': 4,
      'RFCD Account': 5,
      'Sanchaypatra': 10,
      'Treasury Bond': 11,
      'Treasury Bill': 12,
      'Prize Bond': 13,
      'Mutual Fund': 20,
      'Investment': 21,
      'Share': 22,
      'Crypto': 23,
      'Personal Lending': 30,
      'Cash': 31,
      'Other': 32
    };

    // Liability Group Ordering: 1. Credit Cards -> 2. Bank Type -> 3. Non-Bank Type
    const LIABILITY_CATEGORY_PRIORITY = {
      'Credit Card': 1,
      'Personal Loan': 10,
      'Home Loan': 11,
      'Auto Loan': 12,
      'Lending': 20,
      'Other': 21
    };

    function getAssetCategoryOrder(category) {
      return ASSET_CATEGORY_PRIORITY[category] ?? 99;
    }

    function getLiabilityCategoryOrder(category) {
      return LIABILITY_CATEGORY_PRIORITY[category] ?? 99;
    }

    function sortAssetsByGroupOrder(list) {
      return [...(list || [])].sort((a, b) => {
        const diff = getAssetCategoryOrder(a.category) - getAssetCategoryOrder(b.category);
        return diff;
      });
    }

    function sortLiabilitiesByGroupOrder(list) {
      return [...(list || [])].sort((a, b) => {
        const diff = getLiabilityCategoryOrder(a.category) - getLiabilityCategoryOrder(b.category);
        return diff;
      });
    }

    function getAssetTypeTextColor(category) {
      return ASSET_TYPE_TEXT_COLORS[category] || 'text-emerald-600 dark:text-emerald-400';
    }

    function getLiabilityTypeTextColor(category) {
      return LIABILITY_TYPE_TEXT_COLORS[category] || 'text-rose-600 dark:text-rose-400';
    }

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

    const DEFAULT_STATE = (() => {
      try {
        const el = document.getElementById('embeddedDatabasePayload');
        if (el && el.textContent.trim()) {
          return JSON.parse(el.textContent);
        }
      } catch (e) {}
      return {
        activePageId: 'dashboard',
        asOnDate: '22 November 2026',
        assetDisplayCurrency: 'BDT',
        fxRatesToBDT: { ...DEFAULT_FX_RATES },
        assets: [],
        liabilities: [],
        bankLoans: [],
        activeBankLoanId: null,
        nonBankLenders: []
      };
    })();

    let appState = normalizeState(DEFAULT_STATE);
    let assetFilterCat = 'ALL';
    let liabilityFilterCat = 'ALL';
    let assetSortCol = null;
    let assetSortDir = 'asc';
    let liabilitySortCol = null;
    let liabilitySortDir = 'asc';
    let assetChartInstance = null;
    let liabilityChartInstance = null;
    let pendingConfirmCallback = null;
    let uploadedBankLoanSchedule = null;
    let customManualScheduleRows = [];
    let activeCustomSubTab = 'excel';
    let calendarTargetInputId = null;
    let calendarDateFormat = 'long';
    let calendarViewYear = 2026;
    let calendarViewMonth = 10;

    const MONTH_NAMES = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    function getFxRates() {
      return {
        ...DEFAULT_FX_RATES,
        ...(appState && appState.fxRatesToBDT ? appState.fxRatesToBDT : {})
      };
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatMoney(num) {
      const val = Number(num) || 0;
      return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const colors = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        info: 'bg-slate-900 text-white border-slate-700'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold animate-fade-in ${colors[type] || colors.info}`;
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 3400);
    }

    function parseFlexibleDate(str) {
      if (!str) return null;
      const s = String(str).trim();
      const dmyMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
      if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const mIdx = MONTH_NAMES.findIndex(m => m.toLowerCase().startsWith(dmyMatch[2].toLowerCase().slice(0, 3)));
        const year = parseInt(dmyMatch[3], 10);
        if (mIdx >= 0 && day >= 1 && day <= 31) {
          return new Date(year, mIdx, day);
        }
      }
      const parsed = new Date(s);
      return isNaN(parsed.getTime()) ? null : parsed;
    }

    function formatDateLong(dateObj) {
      if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return '';
      const d = String(dateObj.getDate()).padStart(2, '0');
      const m = MONTH_NAMES[dateObj.getMonth()];
      const y = dateObj.getFullYear();
      return `${d} ${m} ${y}`;
    }

    function normalizeDateDisplay(val) {
      if (!val) return '';
      if (typeof val === 'number' && val > 20000 && val < 80000) {
        const utcDays = Math.floor(val - 25569);
        const d = new Date(utcDays * 86400 * 1000);
        if (!isNaN(d.getTime())) return formatDateLong(d);
      }
      const parsed = parseFlexibleDate(val);
      return parsed ? formatDateLong(parsed) : String(val).trim();
    }

    function addMonthsToDateLabel(startDateStr, monthsToAdd) {
      const base = parseFlexibleDate(startDateStr) || new Date(2026, 10, 22);
      const targetMonth = base.getMonth() + monthsToAdd;
      const year = base.getFullYear() + Math.floor(targetMonth / 12);
      const month = ((targetMonth % 12) + 12) % 12;
      const maxDay = new Date(year, month + 1, 0).getDate();
      const day = Math.min(base.getDate(), maxDay);
      return formatDateLong(new Date(year, month, day));
    }

    // Hybrid Calendar Date Picker
    function openHybridDatePicker(inputId, formatMode = 'long', anchorEl = null) {
      calendarTargetInputId = inputId;
      calendarDateFormat = formatMode;
      const inputEl = document.getElementById(inputId);
      const existing = parseFlexibleDate(inputEl ? inputEl.value : '') || new Date(2026, 10, 22);
      calendarViewYear = existing.getFullYear();
      calendarViewMonth = existing.getMonth();

      const monthSel = document.getElementById('calMonthSelect');
      const yearSel = document.getElementById('calYearSelect');
      if (monthSel && monthSel.options.length === 0) {
        monthSel.innerHTML = MONTH_NAMES.map((m, i) => `<option value="${i}">${m}</option>`).join('');
      }
      if (yearSel && yearSel.options.length === 0) {
        const years = [];
        for (let y = 2000; y <= 2060; y++) years.push(`<option value="${y}">${y}</option>`);
        yearSel.innerHTML = years.join('');
      }
      if (monthSel) monthSel.value = String(calendarViewMonth);
      if (yearSel) yearSel.value = String(calendarViewYear);

      renderCustomCalendarGrid();
      const pop = document.getElementById('customCalendarPopover');
      if (!pop) return;
      pop.classList.remove('hidden');

      const rect = (anchorEl || inputEl)?.getBoundingClientRect();
      if (rect) {
        const top = Math.min(window.innerHeight - 310, Math.max(12, rect.bottom + 6));
        const left = Math.min(window.innerWidth - 300, Math.max(12, rect.left - 180));
        pop.style.top = `${top}px`;
        pop.style.left = `${left}px`;
      }
    }

    function closeCustomCalendar() {
      const pop = document.getElementById('customCalendarPopover');
      if (pop) pop.classList.add('hidden');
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
      document.getElementById('calMonthSelect').value = String(calendarViewMonth);
      document.getElementById('calYearSelect').value = String(calendarViewYear);
      renderCustomCalendarGrid();
    }

    function updateCustomCalendarFromSelects() {
      calendarViewMonth = Number(document.getElementById('calMonthSelect').value) || 0;
      calendarViewYear = Number(document.getElementById('calYearSelect').value) || 2026;
      renderCustomCalendarGrid();
    }

    function renderCustomCalendarGrid() {
      const grid = document.getElementById('customCalendarDaysGrid');
      if (!grid) return;
      const firstDay = new Date(calendarViewYear, calendarViewMonth, 1).getDay();
      const daysInMonth = new Date(calendarViewYear, calendarViewMonth + 1, 0).getDate();
      const cells = [];
      for (let i = 0; i < firstDay; i++) cells.push('<div></div>');
      for (let d = 1; d <= daysInMonth; d++) {
        cells.push(`<button type="button" onclick="pickCustomCalendarDay(${d})" class="py-1.5 rounded-lg hover:bg-emerald-600 hover:text-white font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer">${d}</button>`);
      }
      grid.innerHTML = cells.join('');
    }

    function pickCustomCalendarDay(day) {
      const formatted = formatDateLong(new Date(calendarViewYear, calendarViewMonth, day));
      const inputEl = calendarTargetInputId ? document.getElementById(calendarTargetInputId) : null;
      if (inputEl) {
        inputEl.value = formatted;
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      closeCustomCalendar();
    }

    function selectCustomCalendarToday() {
      const now = new Date();
      calendarViewYear = now.getFullYear();
      calendarViewMonth = now.getMonth();
      pickCustomCalendarDay(now.getDate());
    }

    // Persistence (LocalStorage + IndexedDB + Embedded Tag)
    function updateEmbeddedPayloadTag(stateObj) {
      const tag = document.getElementById('embeddedDatabasePayload');
      if (tag) {
        tag.textContent = JSON.stringify(stateObj, null, 2);
      }
    }

    function openIdb() {
      return new Promise((resolve) => {
        if (!window.indexedDB) return resolve(null);
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    async function saveState() {
      updateEmbeddedPayloadTag(appState);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      } catch (e) {}
      const db = await openIdb();
      if (db) {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(appState, IDB_RECORD_KEY);
        } catch (e) {}
      }
    }

    async function loadStateWithPersistence() {
      let loaded = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch (e) {}

      if (!loaded) {
        const db = await openIdb();
        if (db) {
          loaded = await new Promise((resolve) => {
            try {
              const tx = db.transaction(IDB_STORE, 'readonly');
              const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
              req.onsuccess = () => resolve(req.result || null);
              req.onerror = () => resolve(null);
            } catch (e) {
              resolve(null);
            }
          });
        }
      }

      if (loaded && hasAnyUserData(loaded)) {
        appState = normalizeState(loaded);
      } else {
        appState = normalizeState(DEFAULT_STATE);
      }
      try {
        const savedTheme = localStorage.getItem('fin360_theme');
        if (savedTheme === 'light') {
          document.documentElement.classList.remove('dark');
          document.getElementById('sunIcon').classList.add('hidden');
          document.getElementById('moonIcon').classList.remove('hidden');
        }
      } catch (e) {}
    }

    function hasAnyUserData(stateObj) {
      if (!stateObj || typeof stateObj !== 'object') return false;
      return (
        (Array.isArray(stateObj.assets) && stateObj.assets.length > 0) ||
        (Array.isArray(stateObj.liabilities) && stateObj.liabilities.length > 0) ||
        (Array.isArray(stateObj.bankLoans) && stateObj.bankLoans.length > 0) ||
        (Array.isArray(stateObj.nonBankLenders) && stateObj.nonBankLenders.length > 0)
      );
    }

    function normalizeState(raw) {
      const merged = {
        activePageId: 'dashboard',
        asOnDate: '22 November 2026',
        assetDisplayCurrency: 'BDT',
        fxRatesToBDT: { ...DEFAULT_FX_RATES },
        assets: [],
        liabilities: [],
        bankLoans: [],
        activeBankLoanId: null,
        nonBankLenders: [],
        ...(raw && typeof raw === 'object' ? JSON.parse(JSON.stringify(raw)) : {})
      };
      merged.fxRatesToBDT = { ...DEFAULT_FX_RATES, ...(merged.fxRatesToBDT || {}) };
      if (!Array.isArray(merged.assets)) merged.assets = [];
      if (!Array.isArray(merged.liabilities)) merged.liabilities = [];
      if (!Array.isArray(merged.bankLoans)) merged.bankLoans = [];
      if (!Array.isArray(merged.nonBankLenders)) merged.nonBankLenders = [];
      return merged;
    }

    // Currency & Core Financial Calculations
    function assetAmountToBDT(asset) {
      const rates = getFxRates();
      const curr = (asset && asset.currency) || 'BDT';
      const rate = Number(rates[curr]) || 1;
      return (Number(asset && asset.amount) || 0) * rate;
    }

    function convertBDTToDisplayCurrency(amountBDT, targetCurrency) {
      const rates = getFxRates();
      const rate = Number(rates[targetCurrency]) || 1;
      return rate > 0 ? amountBDT / rate : amountBDT;
    }

    function changeAssetDisplayCurrency(curr) {
      appState.assetDisplayCurrency = curr || 'BDT';
      saveState();
      renderAll();
    }

    function getLoanMonthlyEmi(loan) {
      if (!loan) return 0;
      if ((Number(loan.monthlyEmi) || 0) > 0) return Number(loan.monthlyEmi);
      const firstUnpaid = (loan.schedule || []).find(r => r.status !== 'Paid');
      if (firstUnpaid && Number(firstUnpaid.installmentAmount) > 0) return Number(firstUnpaid.installmentAmount);
      return loan.schedule && loan.schedule[0] ? Number(loan.schedule[0].installmentAmount) || 0 : 0;
    }

    function computeBankLoanStats(loan) {
      const sched = Array.isArray(loan && loan.schedule) ? loan.schedule : [];
      const unpaidRows = sched.filter(r => r.status !== 'Paid');
      const remainingPrincipal = unpaidRows.reduce((s, r) => s + (Number(r.principal) || 0), 0);
      const remainingInterest = unpaidRows.reduce((s, r) => s + (Number(r.interest) || 0), 0);
      const lastRow = sched[sched.length - 1];
      return {
        totalCount: sched.length,
        unpaidCount: unpaidRows.length,
        remainingPrincipal: Math.round(remainingPrincipal * 100) / 100,
        remainingInterest: Math.round(remainingInterest * 100) / 100,
        maturityDate: lastRow ? normalizeDateDisplay(lastRow.date) : ''
      };
    }

    function computeLenderStats(lender) {
      const borrowed = Number(lender && lender.borrowingAmount) || 0;
      const paid = (lender && Array.isArray(lender.installments) ? lender.installments : [])
        .reduce((s, inst) => s + (Number(inst.paidAmount) || 0), 0);
      const remainingDue = Math.max(0, Math.round((borrowed - paid) * 100) / 100);
      return {
        borrowed: Math.round(borrowed * 100) / 100,
        paid: Math.round(paid * 100) / 100,
        remainingDue
      };
    }

    function syncAllObligationsToLiabilities() {
      const manualLiabilities = (appState.liabilities || []).filter(
        l => !String(l.id || '').startsWith('sync_loan_') && !String(l.id || '').startsWith('sync_lender_')
      );

      const syncedLoans = (appState.bankLoans || []).map(loan => {
        const stats = computeBankLoanStats(loan);
        return {
          id: `sync_loan_${loan.id}`,
          name: loan.title || 'Bank Loan',
          planDetails: loan.customerNotes || loan.accountNumber || 'Bank Loan Facility',
          category: loan.liabilityType || 'Personal Loan',
          interestRate: Number(loan.interestRate) || 0,
          rateType: 'Fixed',
          amount: stats.remainingPrincipal,
          remainingInterest: stats.remainingInterest,
          totalMonths: `${stats.unpaidCount} / ${stats.totalCount} Month(s)`,
          tenure: stats.maturityDate
        };
      });

      const syncedLenders = (appState.nonBankLenders || []).map(lender => {
        const stats = computeLenderStats(lender);
        return {
          id: `sync_lender_${lender.id}`,
          name: lender.name || 'Personal Lender',
          planDetails: lender.tenureRemarks || 'Personal Borrowing',
          category: 'Lending',
          interestRate: 0,
          rateType: 'Fixed',
          amount: stats.remainingDue,
          remainingInterest: 0,
          totalMonths: 'Flexible',
          tenure: normalizeDateDisplay(lender.tenureRemarks || '')
        };
      });

      appState.liabilities = [...manualLiabilities, ...syncedLoans, ...syncedLenders];
    }

    // Navigation & Page Rendering
    function switchPage(pageId) {
      appState.activePageId = pageId;
      saveState();
      renderPageTabs();
      const pages = ['dashboard', 'assets', 'liabilities', 'bank-liabilities', 'non-bank-liabilities'];
      pages.forEach(pid => {
        const el = document.getElementById(`page-${pid}`);
        if (el) el.classList.toggle('hidden', pid !== pageId);
      });
    }

    function renderPageTabs() {
      const nav = document.getElementById('pageTabsContainer');
      if (!nav) return;
      const tabs = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'assets', label: 'Assets Portfolio' },
        { id: 'liabilities', label: 'Liabilities' },
        { id: 'bank-liabilities', label: 'Bank Loans & EMI' },
        { id: 'non-bank-liabilities', label: 'Non-Bank Lenders' }
      ];
      nav.innerHTML = tabs.map(t => {
        const active = appState.activePageId === t.id;
        return `<button type="button" onclick="switchPage('${t.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
          active
            ? 'bg-emerald-500 text-navy-950 shadow-xs'
            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
        }">${t.label}</button>`;
      }).join('');
    }

    function renderAll() {
      syncAllObligationsToLiabilities();
      const dateText = normalizeDateDisplay(appState.asOnDate) || '22 November 2026';
      const headerDateEl = document.getElementById('headerAsOnDate');
      if (headerDateEl) headerDateEl.textContent = dateText;
      document.querySelectorAll('.js-date-label').forEach(el => {
        el.textContent = dateText;
      });

      renderPageTabs();
      const pages = ['dashboard', 'assets', 'liabilities', 'bank-liabilities', 'non-bank-liabilities'];
      pages.forEach(pid => {
        const el = document.getElementById(`page-${pid}`);
        if (el) el.classList.toggle('hidden', pid !== (appState.activePageId || 'dashboard'));
      });

      renderDashboardPage();
      renderAssetsPage();
      renderLiabilitiesPage();
      renderBankLiabilitiesPage();
      renderNonBankLendersPage();
    }

    function renderDashboardPage() {
      const assets = sortAssetsByGroupOrder(appState.assets || []);
      const liabilities = sortLiabilitiesByGroupOrder(appState.liabilities || []);
      const totalAsset = assets.reduce((s, a) => s + assetAmountToBDT(a), 0);
      const totalLiability = liabilities.reduce((s, l) => s + (Number(l.amount) || 0), 0);
      const totalEquity = totalAsset - totalLiability;

      document.getElementById('kpiTotalAsset').textContent = formatMoney(totalAsset);
      document.getElementById('kpiTotalLiability').textContent = formatMoney(totalLiability);
      document.getElementById('kpiTotalEquity').textContent = formatMoney(totalEquity);
      document.getElementById('tableTotalAsset').textContent = formatMoney(totalAsset);
      document.getElementById('tableTotalLiability').textContent = formatMoney(totalLiability);
      document.getElementById('dashAssetCountBadge').textContent = String(assets.length);
      document.getElementById('dashLiabilityCountBadge').textContent = String(liabilities.length);

      const assetBody = document.getElementById('dashAssetsTableBody');
      assetBody.innerHTML = assets.length === 0
        ? `<tr><td colspan="5" class="py-6 px-3 text-center text-xs text-slate-400">No assets recorded yet.</td></tr>`
        : assets.map((a, idx) => {
            const bdtVal = assetAmountToBDT(a);
            return `<tr class="text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <td class="py-2.5 px-2.5 font-mono text-slate-400">${idx + 1}</td>
              <td class="py-2.5 px-3">
                <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(a.name)}</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(a.planDetails || a.category)}</div>
              </td>
              <td class="py-2.5 px-2.5 text-right font-mono">${(Number(a.interestRate) || 0).toFixed(2)}%</td>
              <td class="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">${formatMoney(bdtVal)}</td>
              <td class="py-2.5 px-3 text-right text-[11px] text-slate-500">${escapeHtml(a.tenure || a.totalMonths || '—')}</td>
            </tr>`;
          }).join('');

      const liabBody = document.getElementById('dashLiabilitiesTableBody');
      liabBody.innerHTML = liabilities.length === 0
        ? `<tr><td colspan="5" class="py-6 px-3 text-center text-xs text-slate-400">No liabilities recorded yet.</td></tr>`
        : liabilities.map((l, idx) => `<tr class="text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40">
            <td class="py-2.5 px-2.5 font-mono text-slate-400">${idx + 1}</td>
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(l.name)}</div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(l.planDetails || l.category)}</div>
            </td>
            <td class="py-2.5 px-2.5 text-right font-mono">${(Number(l.interestRate) || 0).toFixed(2)}%</td>
            <td class="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">${formatMoney(l.amount)}</td>
            <td class="py-2.5 px-3 text-right text-[11px] text-slate-500">${escapeHtml(l.tenure || l.totalMonths || '—')}</td>
          </tr>`).join('');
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
      const dispSym = CURRENCY_SYMBOLS[dispCurr] || '৳';
      const selEl = document.getElementById('assetDisplayCurrencySelect');
      if (selEl) selEl.value = dispCurr;

      document.querySelectorAll('.js-asset-curr-sym').forEach(el => { el.textContent = dispSym; });
      document.getElementById('page2TotalCurrencyCode').textContent = dispCurr;
      document.getElementById('page2TotalCurrencySymbol').textContent = dispSym;

      const allAssets = appState.assets || [];
      const totalBDT = allAssets.reduce((s, a) => s + assetAmountToBDT(a), 0);
      const totalDisp = convertBDTToDisplayCurrency(totalBDT, dispCurr);
      const weightedRate = totalBDT > 0
        ? allAssets.reduce((s, a) => s + assetAmountToBDT(a) * (Number(a.interestRate) || 0), 0) / totalBDT
        : 0;

      document.getElementById('page2TotalAsset').textContent = formatMoney(totalDisp);
      document.getElementById('page2WeightedAvgRate').textContent = weightedRate.toFixed(2);
      document.getElementById('page2TableAvgRate').textContent = `Weighted Average: ${weightedRate.toFixed(2)}%`;
      document.getElementById('page2TableTotalAsset').innerHTML = `<span class="currency-symbol">${dispSym}</span> ${formatMoney(totalDisp)}`;

      // Breakdown by category
      const catMap = {};
      allAssets.forEach(a => {
        const cat = a.category || 'Other';
        const bdt = assetAmountToBDT(a);
        if (!catMap[cat]) catMap[cat] = { count: 0, bdt: 0, weightedSum: 0 };
        catMap[cat].count += 1;
        catMap[cat].bdt += bdt;
        catMap[cat].weightedSum += bdt * (Number(a.interestRate) || 0);
      });

      const catEntries = Object.entries(catMap).sort((a, b) => {
        const orderDiff = getAssetCategoryOrder(a[0]) - getAssetCategoryOrder(b[0]);
        return orderDiff !== 0 ? orderDiff : b[1].bdt - a[1].bdt;
      });
      const clearBtn = document.getElementById('clearAssetTypeFilterBtn');
      if (clearBtn) clearBtn.classList.toggle('hidden', assetFilterCat === 'ALL');

      const bdBody = document.getElementById('assetBreakdownTableBody');
      bdBody.innerHTML = catEntries.length === 0
        ? `<tr><td colspan="5" class="py-4 px-3.5 text-center text-xs text-slate-400">No assets available.</td></tr>`
        : catEntries.map(([cat, info]) => {
            const amt = convertBDTToDisplayCurrency(info.bdt, dispCurr);
            const share = totalBDT > 0 ? (info.bdt / totalBDT) * 100 : 0;
            const wRate = info.bdt > 0 ? info.weightedSum / info.bdt : 0;
            const selected = assetFilterCat === cat;
            const typeColor = getAssetTypeTextColor(cat);
            return `<tr onclick="assetFilterCat='${escapeHtml(cat)}'; renderAssetsPage();" class="text-xs cursor-pointer ${selected ? 'bg-emerald-50 dark:bg-emerald-950/40 font-bold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}">
              <td class="py-2 px-3.5 font-semibold ${typeColor}">${escapeHtml(cat)}</td>
              <td class="py-2 px-3 text-center font-mono">${info.count}</td>
              <td class="py-2 px-3.5 text-right font-mono tabular-nums">${formatMoney(amt)}</td>
              <td class="py-2 px-3.5 text-right font-mono">${share.toFixed(2)}%</td>
              <td class="py-2 px-3.5 text-right font-mono text-indigo-600 dark:text-indigo-400">${wRate.toFixed(2)}%</td>
            </tr>`;
          }).join('');

      document.getElementById('assetBreakdownTotalCount').textContent = String(allAssets.length);
      document.getElementById('assetBreakdownTotalAmt').textContent = formatMoney(totalDisp);
      document.getElementById('assetBreakdownTotalRate').textContent = `${weightedRate.toFixed(2)}%`;

      // Chart
      const chartCanvas = document.getElementById('assetAllocationChart');
      if (chartCanvas && window.Chart) {
        if (assetChartInstance) assetChartInstance.destroy();
        assetChartInstance = new Chart(chartCanvas, {
          type: 'doughnut',
          data: {
            labels: catEntries.map(([c]) => c),
            datasets: [{
              data: catEntries.map(([, v]) => Math.round(convertBDTToDisplayCurrency(v.bdt, dispCurr) * 100) / 100),
              backgroundColor: ['#10b981', '#06b6d4', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }
          }
        });
      }

      const search = (document.getElementById('assetSearchInput')?.value || '').trim().toLowerCase();
      const dd = document.getElementById('assetTypeDropdownFilter');
      if (dd) dd.value = assetFilterCat;

      let filtered = allAssets.filter(a => {
        if (assetFilterCat !== 'ALL' && a.category !== assetFilterCat) return false;
        if (search) {
          const hay = `${a.name} ${a.planDetails} ${a.category}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      if (assetSortCol) {
        filtered = [...filtered].sort((a, b) => {
          let va = assetSortCol === 'bankEntity' ? a.name : assetSortCol === 'amount' ? assetAmountToBDT(a) : a[assetSortCol];
          let vb = assetSortCol === 'bankEntity' ? b.name : assetSortCol === 'amount' ? assetAmountToBDT(b) : b[assetSortCol];
          if (typeof va === 'number' && typeof vb === 'number') return assetSortDir === 'asc' ? va - vb : vb - va;
          return assetSortDir === 'asc'
            ? String(va || '').localeCompare(String(vb || ''))
            : String(vb || '').localeCompare(String(va || ''));
        });
      } else {
        filtered = sortAssetsByGroupOrder(filtered);
      }

      const tbody = document.getElementById('assetsTableBody');
      tbody.innerHTML = filtered.length === 0
        ? `<tr><td colspan="9" class="py-8 px-4 text-center text-xs text-slate-400">No matching assets found.</td></tr>`
        : filtered.map((a, idx) => {
            const dispVal = convertBDTToDisplayCurrency(assetAmountToBDT(a), dispCurr);
            const typeColor = getAssetTypeTextColor(a.category);
            return `<tr class="text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <td class="py-3 px-4 font-mono text-slate-400">${idx + 1}</td>
              <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">${escapeHtml(a.name)}</td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escapeHtml(a.planDetails || '—')}</td>
              <td class="py-3 px-4 font-semibold ${typeColor}">${escapeHtml(a.category)}</td>
              <td class="py-3 px-4 text-right font-mono">${(Number(a.interestRate) || 0).toFixed(2)}%</td>
              <td class="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">${formatMoney(dispVal)}</td>
              <td class="py-3 px-4 text-center text-slate-500">${escapeHtml(a.totalMonths || '—')}</td>
              <td class="py-3 px-4 text-right text-slate-500">${escapeHtml(a.tenure || '—')}</td>
              <td class="py-3 px-4 text-center">
                <div class="inline-flex items-center gap-1.5">
                  <button type="button" onclick="openItemModal('asset', '${escapeHtml(a.id)}')" class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-[11px] font-bold cursor-pointer">Edit</button>
                  <button type="button" onclick="deleteItem('asset', '${escapeHtml(a.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer">Del</button>
                </div>
              </td>
            </tr>`;
          }).join('');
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
      const allLiabs = appState.liabilities || [];
      const totalPrincipal = allLiabs.reduce((s, l) => s + (Number(l.amount) || 0), 0);
      const totalUnaccrued = allLiabs.reduce((s, l) => s + (Number(l.remainingInterest) || 0), 0);
      const weightedCost = totalPrincipal > 0
        ? allLiabs.reduce((s, l) => s + (Number(l.amount) || 0) * (Number(l.interestRate) || 0), 0) / totalPrincipal
        : 0;

      document.getElementById('page3TotalLiability').textContent = formatMoney(totalPrincipal);
      document.getElementById('page3WeightedAvgRate').textContent = weightedCost.toFixed(2);
      document.getElementById('page3TableAvgRate').textContent = `Weighted Average: ${weightedCost.toFixed(2)}%`;
      document.getElementById('page3TableTotalLiability').textContent = formatMoney(totalPrincipal);
      document.getElementById('page3TableLiabilityWithInterest').textContent = formatMoney(totalPrincipal + totalUnaccrued);

      const catMap = {};
      allLiabs.forEach(l => {
        const cat = l.category || 'Other';
        const amt = Number(l.amount) || 0;
        if (!catMap[cat]) catMap[cat] = { count: 0, amt: 0, weightedSum: 0 };
        catMap[cat].count += 1;
        catMap[cat].amt += amt;
        catMap[cat].weightedSum += amt * (Number(l.interestRate) || 0);
      });

      const catEntries = Object.entries(catMap).sort((a, b) => {
        const orderDiff = getLiabilityCategoryOrder(a[0]) - getLiabilityCategoryOrder(b[0]);
        return orderDiff !== 0 ? orderDiff : b[1].amt - a[1].amt;
      });
      const clearBtn = document.getElementById('clearLiabilityTypeFilterBtn');
      if (clearBtn) clearBtn.classList.toggle('hidden', liabilityFilterCat === 'ALL');

      document.getElementById('liabilityBreakdownTableBody').innerHTML = catEntries.length === 0
        ? `<tr><td colspan="5" class="py-4 px-3.5 text-center text-xs text-slate-400">No liabilities available.</td></tr>`
        : catEntries.map(([cat, info]) => {
            const share = totalPrincipal > 0 ? (info.amt / totalPrincipal) * 100 : 0;
            const wRate = info.amt > 0 ? info.weightedSum / info.amt : 0;
            const selected = liabilityFilterCat === cat;
            const typeColor = getLiabilityTypeTextColor(cat);
            return `<tr onclick="liabilityFilterCat='${escapeHtml(cat)}'; renderLiabilitiesPage();" class="text-xs cursor-pointer ${selected ? 'bg-rose-50 dark:bg-rose-950/40 font-bold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}">
              <td class="py-2 px-3.5 font-semibold ${typeColor}">${escapeHtml(cat)}</td>
              <td class="py-2 px-3 text-center font-mono">${info.count}</td>
              <td class="py-2 px-3.5 text-right font-mono tabular-nums">${formatMoney(info.amt)}</td>
              <td class="py-2 px-3.5 text-right font-mono">${share.toFixed(2)}%</td>
              <td class="py-2 px-3.5 text-right font-mono">${wRate.toFixed(2)}%</td>
            </tr>`;
          }).join('');

      document.getElementById('liabilityBreakdownTotalCount').textContent = String(allLiabs.length);
      document.getElementById('liabilityBreakdownTotalAmt').textContent = formatMoney(totalPrincipal);
      document.getElementById('liabilityBreakdownTotalRate').textContent = `${weightedCost.toFixed(2)}%`;

      const chartCanvas = document.getElementById('liabilityAllocationChart');
      if (chartCanvas && window.Chart) {
        if (liabilityChartInstance) liabilityChartInstance.destroy();
        liabilityChartInstance = new Chart(chartCanvas, {
          type: 'doughnut',
          data: {
            labels: catEntries.map(([c]) => c),
            datasets: [{
              data: catEntries.map(([, v]) => Math.round(v.amt * 100) / 100),
              backgroundColor: ['#f43f5e', '#f59e0b', '#6366f1', '#ec4899', '#8b5cf6', '#64748b'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }
          }
        });
      }

      const search = (document.getElementById('liabilitySearchInput')?.value || '').trim().toLowerCase();
      let filtered = allLiabs.filter(l => {
        if (liabilityFilterCat !== 'ALL' && l.category !== liabilityFilterCat) return false;
        if (search) {
          const hay = `${l.name} ${l.planDetails} ${l.category}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      if (liabilitySortCol) {
        filtered = [...filtered].sort((a, b) => {
          const va = liabilitySortCol === 'bankEntity' ? a.name : a[liabilitySortCol];
          const vb = liabilitySortCol === 'bankEntity' ? b.name : b[liabilitySortCol];
          if (typeof va === 'number' && typeof vb === 'number') return liabilitySortDir === 'asc' ? va - vb : vb - va;
          return liabilitySortDir === 'asc'
            ? String(va || '').localeCompare(String(vb || ''))
            : String(vb || '').localeCompare(String(va || ''));
        });
      } else {
        filtered = sortLiabilitiesByGroupOrder(filtered);
      }

      document.getElementById('liabilitiesTableBody').innerHTML = filtered.length === 0
        ? `<tr><td colspan="9" class="py-8 px-4 text-center text-xs text-slate-400">No matching liabilities found.</td></tr>`
        : filtered.map((l, idx) => {
            const isSynced = String(l.id || '').startsWith('sync_');
            const typeColor = getLiabilityTypeTextColor(l.category);
            const actionHtml = isSynced
              ? `<span class="text-[11px] font-semibold text-slate-400">Auto-Synced</span>`
              : `<div class="inline-flex items-center gap-1.5">
                  <button type="button" onclick="openItemModal('liability', '${escapeHtml(l.id)}')" class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 hover:text-white text-[11px] font-bold cursor-pointer">Edit</button>
                  <button type="button" onclick="deleteItem('liability', '${escapeHtml(l.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer">Del</button>
                </div>`;
            return `<tr class="text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <td class="py-3 px-4 font-mono text-slate-400">${idx + 1}</td>
              <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">${escapeHtml(l.name)}</td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escapeHtml(l.planDetails || '—')}</td>
              <td class="py-3 px-4 font-semibold ${typeColor}">${escapeHtml(l.category)}</td>
              <td class="py-3 px-4 text-right font-mono">${(Number(l.interestRate) || 0).toFixed(2)}%</td>
              <td class="py-3 px-4 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">${formatMoney(l.amount)}</td>
              <td class="py-3 px-4 text-center text-slate-500">${escapeHtml(l.totalMonths || '—')}</td>
              <td class="py-3 px-4 text-right text-slate-500">${escapeHtml(l.tenure || '—')}</td>
              <td class="py-3 px-4 text-center">${actionHtml}</td>
            </tr>`;
          }).join('');
    }

    // =========================================================================
    // PAGE 4: BANK LIABILITIES & LOAN EMI SCHEDULE GENERATOR / EXCEL / MANUAL
    // =========================================================================
    function recalculateScheduleRunningBalances(rows, initialDisbursed) {
      let runningPrincipal = Number(initialDisbursed) || rows.reduce((s, r) => s + (Number(r.principal) || 0), 0);
      const normalized = rows.map((r, idx) => {
        const principal = Math.round((Number(r.principal) || 0) * 100) / 100;
        const interest = Math.round((Number(r.interest) || 0) * 100) / 100;
        const instAmt = (Number(r.installmentAmount) || 0) > 0
          ? Math.round(Number(r.installmentAmount) * 100) / 100
          : Math.round((principal + interest) * 100) / 100;
        runningPrincipal = Math.max(0, Math.round((runningPrincipal - principal) * 100) / 100);
        return {
          installmentNo: idx + 1,
          date: normalizeDateDisplay(r.date) || addMonthsToDateLabel(appState.asOnDate, idx),
          installmentAmount: instAmt,
          interest,
          principal,
          remainingOutstanding: runningPrincipal,
          remainingInterest: 0,
          status: r.status === 'Paid' ? 'Paid' : 'Unpaid'
        };
      });

      let futureInterest = 0;
      for (let i = normalized.length - 1; i >= 0; i--) {
        normalized[i].remainingInterest = Math.round(futureInterest * 100) / 100;
        futureInterest += normalized[i].interest;
      }
      return normalized;
    }

    function setBankLoanScheduleMode(mode) {
      document.getElementById('blScheduleEntryMode').value = mode;
      const isAuto = mode === 'auto';
      const autoBtn = document.getElementById('blModeBtnAuto');
      const customBtn = document.getElementById('blModeBtnCustom');
      const autoPanel = document.getElementById('blAutoSchedulePanel');
      const customPanel = document.getElementById('blCustomSchedulePanel');

      if (isAuto) {
        autoBtn.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-indigo-600 text-white border-indigo-500 shadow-xs';
        customBtn.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
        autoPanel.classList.remove('hidden');
        customPanel.classList.add('hidden');
        previewCalculatedEmi();
      } else {
        customBtn.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-indigo-600 text-white border-indigo-500 shadow-xs';
        autoBtn.className = 'p-3 rounded-xl border text-left transition cursor-pointer bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
        autoPanel.classList.add('hidden');
        customPanel.classList.remove('hidden');
        if (customManualScheduleRows.length === 0) {
          addManualScheduleRow();
        } else {
          renderManualScheduleRowsTable();
        }
      }
    }

    function setBankLoanCustomSubTab(subTab) {
      activeCustomSubTab = subTab;
      const excelBtn = document.getElementById('blCustomSubTabExcel');
      const manualBtn = document.getElementById('blCustomSubTabManual');
      const excelBox = document.getElementById('blCustomExcelBox');
      const manualBox = document.getElementById('blCustomManualBox');

      if (subTab === 'excel') {
        excelBtn.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white cursor-pointer';
        manualBtn.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer';
        excelBox.classList.remove('hidden');
      } else {
        manualBtn.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white cursor-pointer';
        excelBtn.className = 'px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer';
        excelBox.classList.add('hidden');
      }
      manualBox.classList.remove('hidden');
      renderManualScheduleRowsTable();
    }

    function renderManualScheduleRowsTable() {
      const tbody = document.getElementById('blManualScheduleRowsBody');
      const countLabel = document.getElementById('blManualRowCountLabel');
      if (countLabel) countLabel.textContent = String(customManualScheduleRows.length);
      if (!tbody) return;

      if (customManualScheduleRows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="py-4 px-3 text-center text-slate-400">No installment rows yet. Click <strong>+ Add Row</strong> or upload an Excel file.</td></tr>`;
        return;
      }

      tbody.innerHTML = customManualScheduleRows.map((row, idx) => {
        const dId = `bl_man_date_${idx}`;
        return `<tr>
          <td class="py-1.5 px-2 text-center font-mono text-slate-400">${idx + 1}</td>
          <td class="py-1.5 px-2">
            <div class="relative flex items-center">
              <input id="${dId}" type="text" value="${escapeHtml(normalizeDateDisplay(row.date || ''))}" onchange="updateManualScheduleRowField(${idx}, 'date', this.value)" class="w-full pl-2 pr-6 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]" />
              <button type="button" onclick="openHybridDatePicker('${dId}', 'long', this)" class="absolute right-1.5 text-slate-400 hover:text-indigo-500 cursor-pointer">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              </button>
            </div>
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${row.installmentAmount || ''}" onchange="updateManualScheduleRowField(${idx}, 'installmentAmount', this.value)" placeholder="0.00" class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono text-[11px]" />
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${row.interest || ''}" onchange="updateManualScheduleRowField(${idx}, 'interest', this.value)" placeholder="0.00" class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono text-[11px]" />
          </td>
          <td class="py-1.5 px-2">
            <input type="number" step="0.01" value="${row.principal || ''}" onchange="updateManualScheduleRowField(${idx}, 'principal', this.value)" placeholder="0.00" class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono text-[11px]" />
          </td>
          <td class="py-1.5 px-2 text-center">
            <select onchange="updateManualScheduleRowField(${idx}, 'status', this.value)" class="px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
              <option value="Unpaid" ${row.status !== 'Paid' ? 'selected' : ''}>Unpaid</option>
              <option value="Paid" ${row.status === 'Paid' ? 'selected' : ''}>Paid</option>
            </select>
          </td>
          <td class="py-1.5 px-2 text-center">
            <button type="button" onclick="removeManualScheduleRow(${idx})" title="Remove row" class="text-rose-500 hover:text-rose-700 font-bold cursor-pointer">✕</button>
          </td>
        </tr>`;
      }).join('');
    }

    function updateManualScheduleRowField(idx, field, val) {
      if (!customManualScheduleRows[idx]) return;
      const row = customManualScheduleRows[idx];
      if (field === 'date') {
        row.date = normalizeDateDisplay(val);
      } else if (field === 'status') {
        row.status = val === 'Paid' ? 'Paid' : 'Unpaid';
      } else {
        const num = Number(val) || 0;
        row[field] = num;
        if (field === 'installmentAmount' && row.interest > 0 && row.principal === 0) {
          row.principal = Math.max(0, Math.round((num - row.interest) * 100) / 100);
        } else if (field === 'interest' && row.installmentAmount > 0) {
          row.principal = Math.max(0, Math.round((row.installmentAmount - num) * 100) / 100);
        } else if (field === 'principal' && row.installmentAmount > 0 && row.interest === 0) {
          row.interest = Math.max(0, Math.round((row.installmentAmount - num) * 100) / 100);
        } else if ((field === 'principal' || field === 'interest') && row.installmentAmount === 0) {
          row.installmentAmount = Math.round(((Number(row.principal) || 0) + (Number(row.interest) || 0)) * 100) / 100;
        }
      }
      renderManualScheduleRowsTable();
    }

    function addManualScheduleRow() {
      const startStr = normalizeDateDisplay(document.getElementById('blFormStartDate')?.value) || normalizeDateDisplay(appState.asOnDate);
      const nextIdx = customManualScheduleRows.length;
      const prevRow = customManualScheduleRows[nextIdx - 1];
      const nextDate = prevRow && prevRow.date
        ? addMonthsToDateLabel(prevRow.date, 1)
        : addMonthsToDateLabel(startStr, nextIdx);
      const defaultEmi = Number(document.getElementById('blFormEmi')?.value) || (prevRow ? prevRow.installmentAmount : 0);

      customManualScheduleRows.push({
        installmentNo: nextIdx + 1,
        date: nextDate,
        installmentAmount: defaultEmi,
        interest: 0,
        principal: defaultEmi,
        status: 'Unpaid'
      });
      renderManualScheduleRowsTable();
    }

    function removeManualScheduleRow(idx) {
      customManualScheduleRows.splice(idx, 1);
      renderManualScheduleRowsTable();
    }

    function prefillManualScheduleFromTerms() {
      const p = Number(document.getElementById('blFormDisbursed').value) || 0;
      const n = Number(document.getElementById('blFormTenure').value) || 0;
      const rate = Number(document.getElementById('blFormRate').value) || 0;
      const start = normalizeDateDisplay(document.getElementById('blFormStartDate').value) || normalizeDateDisplay(appState.asOnDate);
      const emi = Number(document.getElementById('blFormEmi').value) || 0;
      if (p <= 0 || n <= 0) {
        showToast('Enter Disbursed Amount and Tenure first to prefill rows.', 'error');
        return;
      }
      customManualScheduleRows = generateAmortizationSchedule(p, n, rate, start, emi);
      renderManualScheduleRowsTable();
      showToast(`Prefilled ${customManualScheduleRows.length} rows for manual editing.`, 'info');
    }

    function openNewLoanGeneratorModal() {
      uploadedBankLoanSchedule = null;
      customManualScheduleRows = [];
      document.getElementById('bankLoanModalTitle').textContent = 'Add New Bank Loan & EMI Schedule';
      document.getElementById('blFormSubmitBtn').textContent = 'Save Bank Loan';
      document.getElementById('blFormMode').value = 'create';
      document.getElementById('blFormEditId').value = '';
      document.getElementById('blFormTitle').value = '';
      document.getElementById('blFormCustomer').value = '';
      document.getElementById('blFormLiabilityType').value = 'Personal Loan';
      document.getElementById('blFormAccount').value = '';
      document.getElementById('blFormDisbursed').value = '';
      document.getElementById('blFormTenure').value = '';
      document.getElementById('blFormRate').value = '';
      document.getElementById('blFormStartDate').value = normalizeDateDisplay(appState.asOnDate);
      document.getElementById('blFormEmi').value = '';
      document.getElementById('blExcelFileInput').value = '';
      document.getElementById('blExcelStatusText').textContent = 'No file uploaded yet';
      document.getElementById('blClearExcelBtn').classList.add('hidden');
      setBankLoanScheduleMode('auto');
      setBankLoanCustomSubTab('excel');
      document.getElementById('bankLoanModal').classList.remove('hidden');
    }

    function openEditBankLoanModal(loanId) {
      const loan = (appState.bankLoans || []).find(l => l.id === loanId);
      if (!loan) return;
      uploadedBankLoanSchedule = null;
      customManualScheduleRows = JSON.parse(JSON.stringify(loan.schedule || []));
      const currentMonthlyEmi = getLoanMonthlyEmi(loan);
      document.getElementById('bankLoanModalTitle').textContent = 'Edit Bank Loan & Custom EMI Schedule';
      document.getElementById('blFormSubmitBtn').textContent = 'Update Bank Loan';
      document.getElementById('blFormMode').value = 'edit';
      document.getElementById('blFormEditId').value = loan.id;
      document.getElementById('blFormTitle').value = loan.title || '';
      document.getElementById('blFormCustomer').value = loan.customerNotes || '';
      document.getElementById('blFormLiabilityType').value = loan.liabilityType || 'Personal Loan';
      document.getElementById('blFormAccount').value = loan.accountNumber || '';
      document.getElementById('blFormDisbursed').value = loan.disbursedAmount || '';
      document.getElementById('blFormTenure').value = (loan.schedule && loan.schedule.length) || '';
      document.getElementById('blFormRate').value = loan.interestRate ?? '';
      document.getElementById('blFormStartDate').value = normalizeDateDisplay(loan.startDate || appState.asOnDate);
      document.getElementById('blFormEmi').value = currentMonthlyEmi || '';
      document.getElementById('blExcelFileInput').value = '';
      document.getElementById('blExcelStatusText').textContent = 'Loaded existing schedule rows below';
      document.getElementById('blClearExcelBtn').classList.add('hidden');
      // Default to Custom Entry mode when editing so the existing schedule is NEVER accidentally overwritten!
      setBankLoanScheduleMode('custom');
      setBankLoanCustomSubTab('manual');
      document.getElementById('bankLoanModal').classList.remove('hidden');
    }

    function previewCalculatedEmi() {
      const p = Number(document.getElementById('blFormDisbursed').value) || 0;
      const n = Number(document.getElementById('blFormTenure').value) || 0;
      const annualRate = Number(document.getElementById('blFormRate').value) || 0;
      const hintEl = document.getElementById('blFormEmiHint');
      if (!hintEl) return;
      if (p > 0 && n > 0) {
        const r = annualRate / 12 / 100;
        const emi = r > 0 ? (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : p / n;
        hintEl.textContent = `Estimated Monthly EMI: ৳ ${formatMoney(emi)}`;
      } else {
        hintEl.textContent = 'Enter Disbursed Amount, Tenure, and Interest Rate above to auto-calculate EMI schedule.';
      }
    }

    function clearUploadedBankLoanExcel() {
      uploadedBankLoanSchedule = null;
      document.getElementById('blExcelFileInput').value = '';
      document.getElementById('blExcelStatusText').textContent = 'No file uploaded yet';
      document.getElementById('blClearExcelBtn').classList.add('hidden');
    }

    function downloadSampleEmiExcel() {
      if (!window.XLSX) {
        showToast('Excel library not loaded yet.', 'error');
        return;
      }
      const rows = [
        ['Installment No.', 'Installment Date', 'Installment Amount', 'Interest Amount', 'Principal Amount', 'Remaining Outstanding', 'Remaining Interest'],
        [1, '25 October 2026', 21595.80, 1555.56, 20040.24, 979959.76, 164617.32],
        [2, '25 November 2026', 21595.80, 5906.98, 15688.82, 964270.94, 158710.34]
      ];
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'EMI_Schedule');
      XLSX.writeFile(wb, 'Finance360_EMI_Schedule_Template.xlsx');
    }

    function parseNumericCell(val) {
      if (typeof val === 'number') return val;
      const cleaned = String(val ?? '').replace(/[,৳$£€¥₹\s]/g, '');
      return Number(cleaned) || 0;
    }

    function handleBankLoanExcelUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!window.XLSX) {
        showToast('Excel parser unavailable.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const wb = XLSX.read(data, { type: 'array' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          if (!rawRows || rawRows.length === 0) {
            showToast('Uploaded spreadsheet is empty.', 'error');
            return;
          }

          const parsedSchedule = rawRows.map((r, idx) => {
            const keys = Object.keys(r);
            const findCol = (patterns) => {
              const k = keys.find(key => patterns.some(p => key.toLowerCase().includes(p)));
              return k ? r[k] : '';
            };
            const instNo = Number(findCol(['installment no', 'no.', 'sl'])) || (idx + 1);
            const instDate = normalizeDateDisplay(findCol(['installment date', 'date', 'due']));
            const instAmt = parseNumericCell(findCol(['installment amount', 'emi', 'installment']));
            const interestAmt = parseNumericCell(findCol(['interest amount', 'interest']));
            const principalAmt = parseNumericCell(findCol(['principal amount', 'principal']));
            const remPrincipal = parseNumericCell(findCol(['remaining outstanding', 'remaining principal', 'outstanding']));
            const remInterest = parseNumericCell(findCol(['remaining interest']));
            const statusRaw = String(findCol(['status']) || '').trim().toLowerCase();

            return {
              installmentNo: instNo,
              date: instDate || addMonthsToDateLabel(appState.asOnDate, idx),
              installmentAmount: instAmt,
              interest: interestAmt,
              principal: principalAmt,
              remainingOutstanding: remPrincipal,
              remainingInterest: remInterest,
              status: statusRaw === 'paid' ? 'Paid' : 'Unpaid'
            };
          }).filter(item => item.installmentAmount > 0 || item.principal > 0);

          if (parsedSchedule.length === 0) {
            showToast('Could not detect valid EMI columns in file.', 'error');
            return;
          }

          uploadedBankLoanSchedule = parsedSchedule;
          customManualScheduleRows = JSON.parse(JSON.stringify(parsedSchedule));
          const totalPrincipal = parsedSchedule.reduce((s, r) => s + r.principal, 0);
          document.getElementById('blFormDisbursed').value = totalPrincipal.toFixed(2);
          document.getElementById('blFormTenure').value = parsedSchedule.length;
          document.getElementById('blFormStartDate').value = parsedSchedule[0].date;
          document.getElementById('blFormEmi').value = parsedSchedule[0].installmentAmount.toFixed(2);

          document.getElementById('blExcelStatusText').textContent = `Loaded ${parsedSchedule.length} installments from ${file.name}`;
          document.getElementById('blClearExcelBtn').classList.remove('hidden');
          renderManualScheduleRowsTable();
          showToast(`Imported ${parsedSchedule.length} EMI rows from Excel!`, 'success');
        } catch (err) {
          showToast('Failed to parse Excel/CSV file.', 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    }

    function generateAmortizationSchedule(disbursed, tenureMonths, annualRate, startDateStr, emiOverride) {
      const r = annualRate / 12 / 100;
      const emi = emiOverride > 0
        ? emiOverride
        : (r > 0 ? (disbursed * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1) : disbursed / tenureMonths);

      let balance = disbursed;
      const rows = [];
      for (let i = 1; i <= tenureMonths; i++) {
        const interest = r > 0 ? balance * r : 0;
        let principal = emi - interest;
        let instAmt = emi;
        if (i === tenureMonths || principal > balance) {
          principal = balance;
          instAmt = principal + interest;
        }
        balance = Math.max(0, balance - principal);
        rows.push({
          installmentNo: i,
          date: addMonthsToDateLabel(startDateStr, i - 1),
          installmentAmount: Math.round(instAmt * 100) / 100,
          interest: Math.round(interest * 100) / 100,
          principal: Math.round(principal * 100) / 100,
          remainingOutstanding: Math.round(balance * 100) / 100,
          remainingInterest: 0,
          status: 'Unpaid'
        });
      }

      let futureInterest = 0;
      for (let i = rows.length - 1; i >= 0; i--) {
        rows[i].remainingInterest = Math.round(futureInterest * 100) / 100;
        futureInterest += rows[i].interest;
      }
      return rows;
    }

    function handleBankLoanModalSubmit(event) {
      event.preventDefault();
      const mode = document.getElementById('blFormMode').value;
      const editId = document.getElementById('blFormEditId').value;
      const entryMode = document.getElementById('blScheduleEntryMode').value;
      const title = document.getElementById('blFormTitle').value.trim();
      const customerNotes = document.getElementById('blFormCustomer').value.trim();
      const liabilityType = document.getElementById('blFormLiabilityType').value;
      const accountNumber = document.getElementById('blFormAccount').value.trim();
      const disbursedAmount = Number(document.getElementById('blFormDisbursed').value) || 0;
      const tenureMonths = Number(document.getElementById('blFormTenure').value) || 12;
      const interestRate = Number(document.getElementById('blFormRate').value) || 0;
      const startDate = normalizeDateDisplay(document.getElementById('blFormStartDate').value) || normalizeDateDisplay(appState.asOnDate);
      const emiOverride = Number(document.getElementById('blFormEmi').value) || 0;

      let finalSchedule = [];
      if (entryMode === 'custom') {
        const validRows = (customManualScheduleRows || []).filter(
          r => (Number(r.installmentAmount) || 0) > 0 || (Number(r.principal) || 0) > 0 || (Number(r.interest) || 0) > 0
        );
        if (validRows.length === 0) {
          showToast('Please upload an Excel file or enter at least one installment row.', 'error');
          return;
        }
        const sumPrincipal = validRows.reduce((s, r) => s + (Number(r.principal) || 0), 0);
        finalSchedule = recalculateScheduleRunningBalances(validRows, disbursedAmount > 0 ? disbursedAmount : sumPrincipal);
      } else {
        if (disbursedAmount <= 0 || tenureMonths <= 0) {
          showToast('Enter Disbursed Amount and Tenure for automatic calculation.', 'error');
          return;
        }
        finalSchedule = generateAmortizationSchedule(disbursedAmount, tenureMonths, interestRate, startDate, emiOverride);
      }

      const resolvedDisbursed = disbursedAmount > 0
        ? disbursedAmount
        : Math.round(finalSchedule.reduce((s, r) => s + (Number(r.principal) || 0), 0) * 100) / 100;

      const resolvedMonthlyEmi = emiOverride > 0
        ? Math.round(emiOverride * 100) / 100
        : (finalSchedule[0] ? finalSchedule[0].installmentAmount : 0);

      if (mode === 'edit' && editId) {
        const existingIdx = appState.bankLoans.findIndex(l => l.id === editId);
        if (existingIdx >= 0) {
          const prev = appState.bankLoans[existingIdx];
          if (entryMode === 'auto') {
            finalSchedule = finalSchedule.map((row, idx) => ({
              ...row,
              status: prev.schedule && prev.schedule[idx] ? prev.schedule[idx].status : 'Unpaid'
            }));
          }
          appState.bankLoans[existingIdx] = {
            ...prev,
            title,
            customerNotes,
            liabilityType,
            accountNumber,
            disbursedAmount: resolvedDisbursed,
            interestRate,
            startDate,
            monthlyEmi: resolvedMonthlyEmi,
            schedule: finalSchedule
          };
          appState.activeBankLoanId = editId;
          uploadedBankLoanSchedule = null;
          saveState();
          closeModal('bankLoanModal');
          renderAll();
          showToast('Bank loan & EMI schedule updated!', 'success');
          return;
        }
      }

      const newLoan = {
        id: 'loan_' + Date.now(),
        title,
        customerNotes,
        liabilityType,
        accountNumber,
        disbursedAmount: resolvedDisbursed,
        interestRate,
        startDate,
        monthlyEmi: resolvedMonthlyEmi,
        schedule: finalSchedule
      };

      appState.bankLoans.push(newLoan);
      appState.activeBankLoanId = newLoan.id;
      uploadedBankLoanSchedule = null;
      saveState();
      closeModal('bankLoanModal');
      renderAll();
      showToast('Bank loan & EMI schedule saved!', 'success');
    }

    function renderBankLiabilitiesPage() {
      let aggPrincipal = 0;
      let aggInterest = 0;
      appState.bankLoans.forEach(loan => {
        const s = computeBankLoanStats(loan);
        aggPrincipal += s.remainingPrincipal;
        aggInterest += s.remainingInterest;
      });

      document.getElementById('page4AggPrincipal').textContent = formatMoney(aggPrincipal);
      document.getElementById('page4AggInterest').textContent = formatMoney(aggInterest);

      const pillsEl = document.getElementById('bankLoanSelectorPills');
      const workspaceEl = document.getElementById('activeBankLoanWorkspace');

      if (!appState.bankLoans || appState.bankLoans.length === 0) {
        pillsEl.innerHTML = '';
        workspaceEl.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
          No bank loans added yet. Click <strong>+ Generate Bank Loan</strong> to create a schedule or upload an Excel/CSV EMI file.
        </div>`;
        return;
      }

      if (!appState.activeBankLoanId || !appState.bankLoans.some(l => l.id === appState.activeBankLoanId)) {
        appState.activeBankLoanId = appState.bankLoans[0].id;
      }

      pillsEl.innerHTML = appState.bankLoans.map(loan => {
        const active = loan.id === appState.activeBankLoanId;
        const pillLabel = loan.customerNotes ? `${loan.title} — ${loan.customerNotes}` : loan.title;
        return `<button type="button" onclick="appState.activeBankLoanId='${escapeHtml(loan.id)}'; saveState(); renderBankLiabilitiesPage();" class="px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
          active ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
        }">${escapeHtml(pillLabel)}</button>`;
      }).join('');

      const activeLoan = appState.bankLoans.find(l => l.id === appState.activeBankLoanId);
      const stats = computeBankLoanStats(activeLoan);
      const paidCount = stats.totalCount - stats.unpaidCount;
      const monthlyEmi = getLoanMonthlyEmi(activeLoan);
      const firstDate = activeLoan.schedule && activeLoan.schedule[0] ? normalizeDateDisplay(activeLoan.schedule[0].date) : normalizeDateDisplay(activeLoan.startDate || '—');

      workspaceEl.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <!-- Loan Header Bar -->
          <div class="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-slate-900 dark:text-white">${escapeHtml(activeLoan.title)}${activeLoan.customerNotes ? ` — ${escapeHtml(activeLoan.customerNotes)}` : ''}</h3>
                <span class="px-2.5 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">${escapeHtml(activeLoan.liabilityType || 'Personal Loan')}</span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Complete Loan Overview &amp; Installment Amortization Schedule
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" onclick="openEditBankLoanModal('${escapeHtml(activeLoan.id)}')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer">Edit Loan</button>
              <button type="button" onclick="deleteBankLoan('${escapeHtml(activeLoan.id)}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer">Delete Loan</button>
            </div>
          </div>

          <!-- Uniform-Size Loan Facility Details Cards Before EMI Schedule -->
          <div class="p-4 sm:p-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">Loan Facility Details</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs auto-rows-fr">
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Bank Name</span>
                <span class="font-bold text-slate-900 dark:text-white truncate block" title="${escapeHtml(activeLoan.title || '—')}">${escapeHtml(activeLoan.title || '—')}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Loan Product Name</span>
                <span class="font-bold text-slate-900 dark:text-white truncate block" title="${escapeHtml(activeLoan.customerNotes || '—')}">${escapeHtml(activeLoan.customerNotes || '—')}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Loan Account No.</span>
                <span class="font-bold text-slate-900 dark:text-white font-mono truncate block" title="${escapeHtml(activeLoan.accountNumber || '—')}">${escapeHtml(activeLoan.accountNumber || '—')}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Liability Type</span>
                <span class="font-bold text-indigo-600 dark:text-indigo-400 truncate block">${escapeHtml(activeLoan.liabilityType || 'Personal Loan')}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Disbursed Principal</span>
                <span class="font-bold font-mono tabular-nums text-slate-900 dark:text-white block"><span class="currency-symbol">৳</span> ${formatMoney(activeLoan.disbursedAmount)}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Interest Rate</span>
                <span class="font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 block">${(Number(activeLoan.interestRate) || 0).toFixed(2)}% p.a.</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Monthly EMI Amount</span>
                <span class="font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 block"><span class="currency-symbol">৳</span> ${formatMoney(monthlyEmi)}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Tenure &amp; Progress</span>
                <span class="font-bold text-slate-900 dark:text-white block">${stats.totalCount} Months (${paidCount} Paid / ${stats.unpaidCount} Due)</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">First Installment Date</span>
                <span class="font-bold text-slate-900 dark:text-white block">${escapeHtml(firstDate)}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-slate-400 block">Maturity / Final Date</span>
                <span class="font-bold text-slate-900 dark:text-white block">${escapeHtml(stats.maturityDate || '—')}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/50 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-rose-700 dark:text-rose-300 block">Remaining Principal</span>
                <span class="text-sm font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 block"><span class="currency-symbol">৳</span> ${formatMoney(stats.remainingPrincipal)}</span>
              </div>
              <div class="p-3.5 rounded-xl bg-fuchsia-50/70 dark:bg-fuchsia-950/40 border border-fuchsia-200/60 dark:border-fuchsia-900/50 h-20 flex flex-col justify-between">
                <span class="text-[11px] text-fuchsia-700 dark:text-fuchsia-300 block">Remaining Interest</span>
                <span class="text-sm font-bold font-mono tabular-nums text-fuchsia-600 dark:text-fuchsia-400 block"><span class="currency-symbol">৳</span> ${formatMoney(stats.remainingInterest)}</span>
              </div>
            </div>
          </div>

          <!-- EMI Schedule Table -->
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-navy-900 text-white text-[11px] uppercase tracking-wider">
                  <th class="py-2.5 px-3 text-center">No.</th>
                  <th class="py-2.5 px-3">Installment Date</th>
                  <th class="py-2.5 px-3 text-right">Interest (<span class="currency-symbol">৳</span>)</th>
                  <th class="py-2.5 px-3 text-right">Principal (<span class="currency-symbol">৳</span>)</th>
                  <th class="py-2.5 px-3 text-right">Remaining Principal</th>
                  <th class="py-2.5 px-3 text-right">Remaining Interest</th>
                  <th class="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                ${activeLoan.schedule.map((row, idx) => {
                  const isPaid = row.status === 'Paid';
                  const rowInputId = `bl_row_date_${activeLoan.id}_${idx}`;
                  const formattedRowDate = normalizeDateDisplay(row.date);
                  const dateCellHtml = isPaid
                    ? `<span class="text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap">${escapeHtml(formattedRowDate)}</span>`
                    : `<div class="relative flex items-center w-40">
                        <input id="${rowInputId}" type="text" value="${escapeHtml(formattedRowDate)}" onchange="updateBankScheduleRowDate('${escapeHtml(activeLoan.id)}', ${idx}, this.value)" class="w-full pl-2 pr-7 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
                        <button type="button" onclick="openHybridDatePicker('${rowInputId}', 'long', this)" class="absolute right-1.5 text-slate-400 hover:text-indigo-500 cursor-pointer">
                          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        </button>
                      </div>`;
                  return `<tr class="${isPaid ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}">
                    <td class="py-2 px-3 text-center font-mono">${row.installmentNo}</td>
                    <td class="py-2 px-3">${dateCellHtml}</td>
                    <td class="py-2 px-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">${formatMoney(row.interest)}</td>
                    <td class="py-2 px-3 text-right font-mono tabular-nums text-indigo-600 dark:text-indigo-400">${formatMoney(row.principal)}</td>
                    <td class="py-2 px-3 text-right font-mono tabular-nums font-semibold">${formatMoney(row.remainingOutstanding)}</td>
                    <td class="py-2 px-3 text-right font-mono tabular-nums text-slate-500">${formatMoney(row.remainingInterest)}</td>
                    <td class="py-2 px-3 text-center">
                      <button type="button" onclick="toggleBankInstallmentStatus('${escapeHtml(activeLoan.id)}', ${idx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        isPaid ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }">${isPaid ? 'Paid' : 'Unpaid'}</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function updateBankScheduleRowDate(loanId, rowIdx, newVal) {
      const loan = appState.bankLoans.find(l => l.id === loanId);
      if (!loan || !loan.schedule[rowIdx]) return;
      loan.schedule[rowIdx].date = normalizeDateDisplay(newVal);
      saveState();
      renderAll();
    }

    function toggleBankInstallmentStatus(loanId, rowIdx) {
      const loan = appState.bankLoans.find(l => l.id === loanId);
      if (!loan || !loan.schedule[rowIdx]) return;
      loan.schedule[rowIdx].status = loan.schedule[rowIdx].status === 'Paid' ? 'Unpaid' : 'Paid';
      saveState();
      renderAll();
    }

    function deleteBankLoan(loanId) {
      openConfirm('Delete Bank Loan', 'Remove this bank loan and its EMI schedule?', () => {
        appState.bankLoans = appState.bankLoans.filter(l => l.id !== loanId);
        if (appState.activeBankLoanId === loanId) {
          appState.activeBankLoanId = appState.bankLoans[0]?.id || null;
        }
        saveState();
        renderAll();
        showToast('Bank loan deleted.', 'info');
      });
    }

    // =========================================================================
    // PAGE 5: NON-BANK LIABILITIES (PERSONAL LENDERS)
    // =========================================================================
    function openNewLenderModal() {
      document.getElementById('nblFormName').value = '';
      document.getElementById('nblFormAmount').value = '';
      document.getElementById('nblFormDate').value = normalizeDateDisplay(appState.asOnDate);
      document.getElementById('nblFormTenureRemarks').value = '';
      document.getElementById('newLenderModal').classList.remove('hidden');
    }

    function handleNewLenderSubmit(event) {
      event.preventDefault();
      const name = document.getElementById('nblFormName').value.trim();
      const borrowingAmount = Number(document.getElementById('nblFormAmount').value) || 0;
      const borrowingDate = normalizeDateDisplay(document.getElementById('nblFormDate').value);
      const tenureRemarks = document.getElementById('nblFormTenureRemarks').value.trim();

      appState.nonBankLenders.push({
        id: 'lender_' + Date.now(),
        name,
        borrowingAmount,
        borrowingDate,
        tenureRemarks,
        installments: [
          { paymentDate: '', paidAmount: 0, remarks: '' }
        ]
      });

      saveState();
      closeModal('newLenderModal');
      renderAll();
      showToast('Personal lender added!', 'success');
    }

    function renderNonBankLendersPage() {
      let totBorrowed = 0;
      let totPaid = 0;
      let totDue = 0;

      appState.nonBankLenders.forEach(l => {
        const s = computeLenderStats(l);
        totBorrowed += s.borrowed;
        totPaid += s.paid;
        totDue += s.remainingDue;
      });

      document.getElementById('nblTotalBorrowed').textContent = formatMoney(totBorrowed);
      document.getElementById('nblTotalPaid').textContent = formatMoney(totPaid);
      document.getElementById('nblTotalDue').textContent = formatMoney(totDue);

      const tbody = document.getElementById('nonBankLendersTableBody');
      if (appState.nonBankLenders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-10 px-4 text-center text-xs text-slate-400">No personal lenders recorded yet. Click <strong>+ Add New Lender</strong> to start tracking.</td></tr>`;
        return;
      }

      tbody.innerHTML = appState.nonBankLenders.map(lender => {
        const stats = computeLenderStats(lender);
        const rows = lender.installments && lender.installments.length > 0
          ? lender.installments
          : [{ paymentDate: '', paidAmount: 0, remarks: '' }];
        const span = rows.length;
        const tenureText = (lender.tenureRemarks || '').trim();
        const borrowDateText = normalizeDateDisplay(lender.borrowingDate || '');

        return rows.map((inst, rIdx) => {
          const payDateId = `nbl_pdate_${lender.id}_${rIdx}`;
          const isLocked = Boolean(inst.locked);
          const firstCols = rIdx === 0 ? `
            <td rowspan="${span}" class="py-3 px-3 align-top border-b border-slate-200 dark:border-slate-800">
              <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(lender.name)}</div>
              ${tenureText ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(normalizeDateDisplay(tenureText))}</div>` : ''}
              <button type="button" onclick="addLenderInstallmentRow('${escapeHtml(lender.id)}')" class="mt-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer">+ Add Payment Row</button>
            </td>
            <td rowspan="${span}" class="py-3 px-3 text-right align-top font-mono tabular-nums font-bold border-b border-slate-200 dark:border-slate-800">${formatMoney(stats.borrowed)}</td>
            <td rowspan="${span}" class="py-3 px-3 text-center align-top text-slate-600 dark:text-slate-300 whitespace-nowrap border-b border-slate-200 dark:border-slate-800">${escapeHtml(borrowDateText)}</td>
            <td rowspan="${span}" class="py-3 px-3 text-right align-top font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 border-b border-slate-200 dark:border-slate-800">${formatMoney(stats.remainingDue)}</td>
          ` : '';

          const lastCol = rIdx === 0 ? `
            <td rowspan="${span}" class="py-3 px-3 text-center align-top border-b border-slate-200 dark:border-slate-800">
              <button type="button" onclick="deleteLender('${escapeHtml(lender.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer">Delete Lender</button>
            </td>
          ` : '';

          if (isLocked) {
            return `<tr class="text-xs ${rIdx === span - 1 ? 'border-b border-slate-200 dark:border-slate-800' : 'border-b border-slate-100 dark:border-slate-800/50'}">
              ${firstCols}
              <td class="py-2.5 px-3 text-center text-slate-700 dark:text-slate-200 whitespace-nowrap">${escapeHtml(normalizeDateDisplay(inst.paymentDate || '—'))}</td>
              <td class="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">${formatMoney(inst.paidAmount)}</td>
              <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                <div class="flex items-center justify-between gap-2">
                  <span>${escapeHtml(inst.remarks || '—')}</span>
                  <button type="button" onclick="deleteLenderInstallmentRow('${escapeHtml(lender.id)}', ${rIdx})" title="Delete this payment entry" class="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold shrink-0 cursor-pointer">Delete</button>
                </div>
              </td>
              ${lastCol}
            </tr>`;
          }

          const paidAmtId = `nbl_pamt_${lender.id}_${rIdx}`;
          const remarksId = `nbl_prem_${lender.id}_${rIdx}`;
          return `<tr class="text-xs ${rIdx === span - 1 ? 'border-b border-slate-200 dark:border-slate-800' : 'border-b border-slate-100 dark:border-slate-800/50'}">
            ${firstCols}
            <td class="py-2 px-3">
              <div class="relative flex items-center w-36 mx-auto">
                <input id="${payDateId}" type="text" value="${escapeHtml(normalizeDateDisplay(inst.paymentDate || ''))}" placeholder="Payment date" class="w-full pl-2 pr-7 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
                <button type="button" onclick="openHybridDatePicker('${payDateId}', 'long', this)" class="absolute right-1.5 text-slate-400 hover:text-amber-500 cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </button>
              </div>
            </td>
            <td class="py-2 px-3 text-right">
              <input id="${paidAmtId}" type="number" step="0.01" value="${Number(inst.paidAmount) || ''}" placeholder="0.00" class="w-28 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right font-mono text-xs" />
            </td>
            <td class="py-2 px-3">
              <div class="flex items-center gap-1.5">
                <input id="${remarksId}" type="text" value="${escapeHtml(inst.remarks || '')}" placeholder="Remarks..." class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
                <button type="button" onclick="saveAndLockLenderInstallment('${escapeHtml(lender.id)}', ${rIdx})" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 cursor-pointer">Save</button>
                <button type="button" onclick="deleteLenderInstallmentRow('${escapeHtml(lender.id)}', ${rIdx})" title="Remove row" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold shrink-0 cursor-pointer">✕</button>
              </div>
            </td>
            ${lastCol}
          </tr>`;
        }).join('');
      }).join('');
    }

    function addLenderInstallmentRow(lenderId) {
      const lender = appState.nonBankLenders.find(l => l.id === lenderId);
      if (!lender) return;
      if (!Array.isArray(lender.installments)) lender.installments = [];
      lender.installments.push({ paymentDate: '', paidAmount: 0, remarks: '', locked: false });
      saveState();
      renderNonBankLendersPage();
    }

    function saveAndLockLenderInstallment(lenderId, rowIdx) {
      const lender = appState.nonBankLenders.find(l => l.id === lenderId);
      if (!lender || !lender.installments[rowIdx]) return;
      const dateVal = document.getElementById(`nbl_pdate_${lenderId}_${rowIdx}`)?.value || '';
      const amtVal = Number(document.getElementById(`nbl_pamt_${lenderId}_${rowIdx}`)?.value) || 0;
      const remVal = document.getElementById(`nbl_prem_${lenderId}_${rowIdx}`)?.value || '';

      if (!dateVal.trim() && amtVal <= 0 && !remVal.trim()) {
        showToast('Enter payment date, amount, or remarks before saving.', 'error');
        return;
      }

      lender.installments[rowIdx] = {
        paymentDate: normalizeDateDisplay(dateVal.trim()),
        paidAmount: amtVal,
        remarks: remVal.trim(),
        locked: true
      };
      saveState();
      renderAll();
      showToast('Payment entry saved and locked.', 'success');
    }

    function deleteLenderInstallmentRow(lenderId, rowIdx) {
      const lender = appState.nonBankLenders.find(l => l.id === lenderId);
      if (!lender || !Array.isArray(lender.installments)) return;
      openConfirm('Delete Payment Entry', 'Remove this payment entry and recalculate remaining due?', () => {
        lender.installments.splice(rowIdx, 1);
        if (lender.installments.length === 0) {
          lender.installments.push({ paymentDate: '', paidAmount: 0, remarks: '', locked: false });
        }
        saveState();
        renderAll();
        showToast('Payment entry deleted.', 'info');
      });
    }

    function deleteLender(lenderId) {
      openConfirm('Delete Personal Lender', 'Remove this personal lender record?', () => {
        appState.nonBankLenders = appState.nonBankLenders.filter(l => l.id !== lenderId);
        saveState();
        renderAll();
        showToast('Lender deleted.', 'info');
      });
    }

    // =========================================================================
    // MODALS: ADD/EDIT ASSET OR LIABILITY, FX RATES, STATEMENT DATE, CONFIRM
    // =========================================================================
    function toggleAssetTenureUnit() {
      const unit = document.getElementById('assetTenureUnitInput').value;
      const valInput = document.getElementById('assetTenureValueInput');
      if (unit === 'Flexible') {
        valInput.value = '';
        valInput.disabled = true;
        valInput.placeholder = 'Flexible';
        valInput.classList.add('opacity-50');
      } else {
        valInput.disabled = false;
        valInput.placeholder = 'e.g., 12';
        valInput.classList.remove('opacity-50');
      }
    }

    function openItemModal(type, id = null) {
      document.getElementById('itemTypeInput').value = type;
      document.getElementById('itemIdInput').value = id || '';

      const catSelect = document.getElementById('itemCategoryInput');
      const cats = type === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;
      catSelect.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

      const isAsset = type === 'asset';
      document.getElementById('itemCategoryLabel').textContent = isAsset ? 'Asset Type *' : 'Liability Type *';
      document.getElementById('itemPlanLabel').textContent = isAsset ? 'Asset Description' : 'Liability Description';
      document.getElementById('itemTotalMonthsLabel').textContent = 'Tenure';
      document.getElementById('itemTenureLabel').textContent = 'Maturity Date';
      document.getElementById('itemCurrencyInput').classList.toggle('hidden', !isAsset);

      const existing = id
        ? (isAsset ? appState.assets : appState.liabilities).find(x => x.id === id)
        : null;

      document.getElementById('itemModalTitle').textContent = existing
        ? (isAsset ? 'Modify Asset' : 'Modify Liability')
        : (isAsset ? 'Add New Asset' : 'Add New Liability');

      document.getElementById('itemNameInput').value = existing ? existing.name : '';
      catSelect.value = existing ? existing.category : cats[0];
      document.getElementById('itemPlanInput').value = existing ? (existing.planDetails || '') : '';
      document.getElementById('itemCurrencyInput').value = existing && existing.currency ? existing.currency : (appState.assetDisplayCurrency || 'BDT');
      document.getElementById('itemAmountInput').value = existing ? existing.amount : '';
      document.getElementById('itemRateInput').value = existing ? existing.interestRate : '';
      document.getElementById('itemRateTypeInput').value = existing ? (existing.rateType || 'Fixed') : 'Fixed';
      document.getElementById('itemTenureInput').value = existing ? (existing.tenure || '') : '';

      const rawTenure = existing ? (existing.totalMonths || '').trim() : '';
      if (/^flexible$/i.test(rawTenure)) {
        document.getElementById('assetTenureUnitInput').value = 'Flexible';
        document.getElementById('assetTenureValueInput').value = '';
      } else {
        const match = rawTenure.match(/^(\d+(?:\.\d+)?)\s*(day|month|year)/i);
        if (match) {
          document.getElementById('assetTenureValueInput').value = match[1];
          const u = match[2].toLowerCase();
          document.getElementById('assetTenureUnitInput').value =
            u === 'day' ? 'Day(s)' : u === 'year' ? 'Year(s)' : 'Month(s)';
        } else {
          document.getElementById('assetTenureValueInput').value = rawTenure;
          document.getElementById('assetTenureUnitInput').value = 'Month(s)';
        }
      }
      toggleAssetTenureUnit();

      document.getElementById('itemModal').classList.remove('hidden');
    }

    function handleItemSubmit(event) {
      event.preventDefault();
      const type = document.getElementById('itemTypeInput').value;
      const id = document.getElementById('itemIdInput').value;

      let tenureStr = '';
      const unit = document.getElementById('assetTenureUnitInput').value;
      const val = document.getElementById('assetTenureValueInput').value.trim();
      if (unit === 'Flexible') {
        tenureStr = 'Flexible';
      } else if (val) {
        tenureStr = `${val} ${unit}`;
      }

      const entry = {
        id: id || `${type}_${Date.now()}`,
        name: document.getElementById('itemNameInput').value.trim(),
        category: document.getElementById('itemCategoryInput').value,
        planDetails: document.getElementById('itemPlanInput').value.trim(),
        currency: type === 'asset' ? document.getElementById('itemCurrencyInput').value : 'BDT',
        amount: Number(document.getElementById('itemAmountInput').value) || 0,
        interestRate: Number(document.getElementById('itemRateInput').value) || 0,
        rateType: document.getElementById('itemRateTypeInput').value,
        totalMonths: tenureStr,
        tenure: normalizeDateDisplay(document.getElementById('itemTenureInput').value.trim())
      };

      const list = type === 'asset' ? appState.assets : appState.liabilities;
      const idx = list.findIndex(x => x.id === entry.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...entry };
      else list.push(entry);

      saveState();
      closeModal('itemModal');
      renderAll();
      showToast(`${type === 'asset' ? 'Asset' : 'Liability'} saved!`, 'success');
    }

    function deleteItem(type, id) {
      openConfirm(`Delete ${type === 'asset' ? 'Asset' : 'Liability'}`, 'Are you sure you want to remove this entry?', () => {
        if (type === 'asset') {
          appState.assets = appState.assets.filter(a => a.id !== id);
        } else {
          appState.liabilities = appState.liabilities.filter(l => l.id !== id);
        }
        saveState();
        renderAll();
        showToast('Entry removed.', 'info');
      });
    }

    function openFxModal() {
      const r = getFxRates();
      document.getElementById('fxUsdInput').value = r.USD;
      document.getElementById('fxGbpInput').value = r.GBP;
      document.getElementById('fxEurInput').value = r.EUR;
      document.getElementById('fxSgdInput').value = r.SGD;
      document.getElementById('fxMyrInput').value = r.MYR;
      document.getElementById('fxThbInput').value = r.THB;
      document.getElementById('fxIdrInput').value = r.IDR;
      document.getElementById('fxNprInput').value = r.NPR;
      document.getElementById('fxCnyInput').value = r.CNY;
      document.getElementById('fxJpyInput').value = r.JPY;
      document.getElementById('fxCadInput').value = r.CAD;
      document.getElementById('fxInrInput').value = r.INR;
      document.getElementById('fxModal').classList.remove('hidden');
    }

    function handleFxSubmit(event) {
      event.preventDefault();
      appState.fxRatesToBDT = {
        BDT: 1,
        USD: Number(document.getElementById('fxUsdInput').value) || DEFAULT_FX_RATES.USD,
        GBP: Number(document.getElementById('fxGbpInput').value) || DEFAULT_FX_RATES.GBP,
        EUR: Number(document.getElementById('fxEurInput').value) || DEFAULT_FX_RATES.EUR,
        SGD: Number(document.getElementById('fxSgdInput').value) || DEFAULT_FX_RATES.SGD,
        MYR: Number(document.getElementById('fxMyrInput').value) || DEFAULT_FX_RATES.MYR,
        THB: Number(document.getElementById('fxThbInput').value) || DEFAULT_FX_RATES.THB,
        IDR: Number(document.getElementById('fxIdrInput').value) || DEFAULT_FX_RATES.IDR,
        NPR: Number(document.getElementById('fxNprInput').value) || DEFAULT_FX_RATES.NPR,
        CNY: Number(document.getElementById('fxCnyInput').value) || DEFAULT_FX_RATES.CNY,
        JPY: Number(document.getElementById('fxJpyInput').value) || DEFAULT_FX_RATES.JPY,
        CAD: Number(document.getElementById('fxCadInput').value) || DEFAULT_FX_RATES.CAD,
        INR: Number(document.getElementById('fxInrInput').value) || DEFAULT_FX_RATES.INR
      };
      saveState();
      closeModal('fxModal');
      renderAll();
      showToast('Currency exchange rates updated!', 'success');
    }

    function openDateModal() {
      document.getElementById('asOnDateInput').value = normalizeDateDisplay(appState.asOnDate);
      document.getElementById('dateModal').classList.remove('hidden');
    }

    function handleDateSubmit(event) {
      event.preventDefault();
      appState.asOnDate = normalizeDateDisplay(document.getElementById('asOnDateInput').value.trim()) || '21 November 2026';
      saveState();
      closeModal('dateModal');
      renderAll();
      showToast('Statement date updated!', 'success');
    }

    function closeModal(modalId) {
      const el = document.getElementById(modalId);
      if (el) el.classList.add('hidden');
      closeCustomCalendar();
    }

    function openConfirm(title, message, onOk) {
      document.getElementById('confirmTitle').textContent = title;
      document.getElementById('confirmMessage').textContent = message;
      pendingConfirmCallback = onOk;
      document.getElementById('confirmOkBtn').onclick = () => {
        closeModal('confirmModal');
        if (typeof pendingConfirmCallback === 'function') pendingConfirmCallback();
      };
      document.getElementById('confirmModal').classList.remove('hidden');
    }

    function requestResetData() {
      toggleDataMenu();
      openConfirm('Reset to Default', 'This will clear all current Assets, Liabilities, Bank Loans, and Lenders back to a clean slate. Continue?', async () => {
        appState = normalizeState(DEFAULT_STATE);
        saveState();
        renderAll();
        showToast('Workbook reset to clean default state.', 'info');
      });
    }

    // =========================================================================
    // HEADER CONTROLS & MULTI-FORMAT EXPORTS (HTML, ZIP, JSON, XLSX)
    // =========================================================================
    function toggleDataMenu() {
      const drop = document.getElementById('dataMenuDropdown');
      if (drop) drop.classList.toggle('hidden');
    }

    function toggleTheme() {
      const html = document.documentElement;
      const isDark = html.classList.toggle('dark');
      document.getElementById('sunIcon').classList.toggle('hidden', !isDark);
      document.getElementById('moonIcon').classList.toggle('hidden', isDark);
      try {
        localStorage.setItem('fin360_theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    }

    function getStandaloneAppHtmlString() {
      updateEmbeddedPayloadTag(appState);
      return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    }

    function triggerDownloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    function exportHTML() {
      toggleDataMenu();
      const htmlContent = getStandaloneAppHtmlString();
      triggerDownloadBlob(new Blob([htmlContent], { type: 'text/html;charset=utf-8' }), 'Finance360_Degree_With_Database.html');
      showToast('Exported standalone HTML with embedded database!', 'success');
    }

    function downloadDatabaseJson() {
      toggleDataMenu();
      const dbExport = {
        appName: 'Finance360°',
        exportedAt: new Date().toISOString(),
        asOnDate: appState.asOnDate,
        database: appState
      };
      const jsonStr = JSON.stringify(dbExport, null, 2);
      triggerDownloadBlob(new Blob([jsonStr], { type: 'application/json;charset=utf-8' }), 'Finance360_Database.json');
      showToast('Database downloaded as Finance360_Database.json!', 'success');
    }

    function downloadDatabaseExcel() {
      toggleDataMenu();
      if (!window.XLSX) {
        showToast('Excel library is still loading, please try again.', 'error');
        return;
      }
      try {
        syncAllObligationsToLiabilities();
        const wb = XLSX.utils.book_new();

        // 1. Summary Sheet
        const totalAssetBDT = (appState.assets || []).reduce((s, a) => s + assetAmountToBDT(a), 0);
        const totalLiabilityBDT = (appState.liabilities || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
        const summaryRows = [
          { Metric: 'Application', Value: 'Finance360°' },
          { Metric: 'Developed By', Value: 'MD. APPEL MAHMUD SAGAR' },
          { Metric: 'As On Date', Value: normalizeDateDisplay(appState.asOnDate) },
          { Metric: 'Total Asset (BDT)', Value: Math.round(totalAssetBDT * 100) / 100 },
          { Metric: 'Total Liability (BDT)', Value: Math.round(totalLiabilityBDT * 100) / 100 },
          { Metric: 'Total Equity / Net Worth (BDT)', Value: Math.round((totalAssetBDT - totalLiabilityBDT) * 100) / 100 }
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

        // 2. Assets Sheet
        const assetRows = (appState.assets || []).map((a, idx) => ({
          'No.': idx + 1,
          'Bank / Entity Name': a.name || '',
          'Asset Description': a.planDetails || '',
          'Asset Type': a.category || '',
          'Currency': a.currency || 'BDT',
          'Original Amount': Number(a.amount) || 0,
          'Amount (BDT)': Math.round(assetAmountToBDT(a) * 100) / 100,
          'Interest/Profit Rate (%)': Number(a.interestRate) || 0,
          'Rate Basis': a.rateType || 'Fixed',
          'Total Months': a.totalMonths || '',
          'Tenure / Maturity Date': a.tenure ? normalizeDateDisplay(a.tenure) : ''
        }));
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.json_to_sheet(assetRows.length ? assetRows : [{ Message: 'No assets recorded' }]),
          'Assets'
        );

        // 3. Liabilities Sheet
        const liabilityRows = (appState.liabilities || []).map((l, idx) => ({
          'No.': idx + 1,
          'Bank / Entity Name': l.name || '',
          'Liability Description': l.planDetails || '',
          'Liability Type': l.category || '',
          'Interest Rate (%)': Number(l.interestRate) || 0,
          'Principal Amount (BDT)': Number(l.amount) || 0,
          'Remaining Interest (BDT)': Number(l.remainingInterest) || 0,
          'Total Months': l.totalMonths || '',
          'Tenure / Due Date': l.tenure ? normalizeDateDisplay(l.tenure) : ''
        }));
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.json_to_sheet(liabilityRows.length ? liabilityRows : [{ Message: 'No liabilities recorded' }]),
          'Liabilities'
        );

        // 4. Bank Loans & EMI Schedules Sheets
        const loanOverviewRows = [];
        const emiScheduleRows = [];
        (appState.bankLoans || []).forEach((loan, idx) => {
          const stats = computeBankLoanStats(loan);
          loanOverviewRows.push({
            'No.': idx + 1,
            'Bank Name': loan.title || '',
            'Loan Product Name': loan.customerNotes || '',
            'Liability Type': loan.liabilityType || 'Personal Loan',
            'Loan Account No.': loan.accountNumber || '',
            'Disbursed Amount (BDT)': Number(loan.disbursedAmount) || 0,
            'Monthly EMI (BDT)': getLoanMonthlyEmi(loan),
            'Interest Rate (%)': Number(loan.interestRate) || 0,
            'First Installment Date': normalizeDateDisplay(loan.startDate || ''),
            'Maturity Date': stats.maturityDate || '',
            'Remaining Principal (BDT)': stats.remainingPrincipal,
            'Remaining Interest (BDT)': stats.remainingInterest
          });
          (loan.schedule || []).forEach(row => {
            emiScheduleRows.push({
              'Bank Name': loan.title || '',
              'Loan Product Name': loan.customerNotes || '',
              'Installment No.': row.installmentNo,
              'Installment Date': normalizeDateDisplay(row.date || ''),
              'Installment Amount (BDT)': Number(row.installmentAmount) || 0,
              'Interest Amount (BDT)': Number(row.interest) || 0,
              'Principal Amount (BDT)': Number(row.principal) || 0,
              'Remaining Outstanding (BDT)': Number(row.remainingOutstanding) || 0,
              'Remaining Interest (BDT)': Number(row.remainingInterest) || 0,
              'Status': row.status || 'Unpaid'
            });
          });
        });
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.json_to_sheet(loanOverviewRows.length ? loanOverviewRows : [{ Message: 'No bank loans recorded' }]),
          'Bank_Loans'
        );
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.json_to_sheet(emiScheduleRows.length ? emiScheduleRows : [{ Message: 'No EMI schedules recorded' }]),
          'Bank_EMI_Schedules'
        );

        // 5. Non-Bank Lenders Sheet
        const lenderRows = [];
        (appState.nonBankLenders || []).forEach(lender => {
          const stats = computeLenderStats(lender);
          const insts = lender.installments && lender.installments.length ? lender.installments : [{}];
          insts.forEach((inst, i) => {
            lenderRows.push({
              'Lender Name': lender.name || '',
              'Tenure / Remarks': lender.tenureRemarks ? normalizeDateDisplay(lender.tenureRemarks) : '',
              'Borrowed Amount (BDT)': i === 0 ? stats.borrowed : '',
              'Borrowing Date': i === 0 ? normalizeDateDisplay(lender.borrowingDate || '') : '',
              'Remaining Due (BDT)': i === 0 ? stats.remainingDue : '',
              'Payment Date': inst.paymentDate ? normalizeDateDisplay(inst.paymentDate) : '',
              'Paid Amount (BDT)': Number(inst.paidAmount) || 0,
              'Installment Remarks': inst.remarks || ''
            });
          });
        });
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.json_to_sheet(lenderRows.length ? lenderRows : [{ Message: 'No personal lenders recorded' }]),
          'Non_Bank_Lenders'
        );

        // 6. Exchange Rates Sheet
        const fx = getFxRates();
        const fxRows = Object.entries(fx).map(([currency, rateToBDT]) => ({
          Currency: currency,
          'Rate to BDT (৳)': Number(rateToBDT) || 1
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fxRows), 'Exchange_Rates');

        XLSX.writeFile(wb, 'Finance360_Database.xlsx');
        showToast('Database downloaded as Finance360_Database.xlsx!', 'success');
      } catch (err) {
        showToast('Failed to export Excel database.', 'error');
      }
    }

    async function exportWebsiteProjectZip() {
      toggleDataMenu();
      if (!window.JSZip) {
        showToast('ZIP library is still loading, please try again.', 'error');
        return;
      }

      try {
        updateEmbeddedPayloadTag(appState);
        const cloneDoc = document.documentElement.cloneNode(true);

        const styleTags = cloneDoc.querySelectorAll('head style');
        let extractedCss = '/* Finance360° Custom Styles */\n';
        styleTags.forEach(st => {
          extractedCss += (st.textContent || '') + '\n';
          st.remove();
        });
        const linkCss = cloneDoc.ownerDocument.createElement('link');
        linkCss.setAttribute('rel', 'stylesheet');
        linkCss.setAttribute('href', './styles.css');
        cloneDoc.querySelector('head').appendChild(linkCss);

        const bodyScripts = Array.from(cloneDoc.querySelectorAll('body script')).filter(
          s => s.id !== 'embeddedDatabasePayload' && !s.src
        );
        let extractedJs = '/* Finance360° Application Logic & Database Engine */\n';
        bodyScripts.forEach(sc => {
          extractedJs += (sc.textContent || '') + '\n';
          sc.remove();
        });
        const appScriptTag = cloneDoc.ownerDocument.createElement('script');
        appScriptTag.setAttribute('src', './app.js');
        cloneDoc.querySelector('body').appendChild(appScriptTag);

        const cleanHtml = '<!DOCTYPE html>\n' + cloneDoc.outerHTML;
        const dbJson = JSON.stringify(appState, null, 2);

        const zip = new JSZip();
        zip.file('index.html', cleanHtml);
        zip.file('styles.css', extractedCss.trim() + '\n');
        zip.file('app.js', extractedJs.trim() + '\n');
        zip.file('database.json', dbJson);
        zip.file(
          'README.md',
          '# Finance360° — Web Project\n\nDeveloped by **MD. APPEL MAHMUD SAGAR**\n\n## Included Files\n- `index.html` — Main HTML structure with embedded database snapshot\n- `styles.css` — Custom stylesheet\n- `app.js` — Application JavaScript logic\n- `database.json` — Exported JSON database backup\n'
        );

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        triggerDownloadBlob(zipBlob, 'Finance360_Project.zip');
        showToast('Exported Finance360_Project.zip (HTML, CSS, JS & Database)!', 'success');
      } catch (err) {
        showToast('Failed to generate project ZIP.', 'error');
      }
    }

    // =========================================================================
    // BOOTSTRAP ON WINDOW LOAD
    // =========================================================================
    window.onload = async function () {
      document.documentElement.classList.add('dark');
      document.getElementById('sunIcon').classList.remove('hidden');
      document.getElementById('moonIcon').classList.add('hidden');

      await loadStateWithPersistence();
      renderAll();
    };
