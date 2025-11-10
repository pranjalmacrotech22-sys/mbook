document.addEventListener('DOMContentLoaded', () => {
    // --- AUTH & NEW ELEMENT SELECTORS ---
    const loginPage = document.getElementById('login-page');
    const appContainer = document.querySelector('.app-container');
    const loginForm = document.getElementById('login-form');
    const loginButton = document.getElementById('login-button');
    const loginErrorMessage = document.getElementById('login-error-message');
    const logoutBtn = document.getElementById('logout-btn');
    const registerModal = document.getElementById('register-modal');
    
    // --- DASHBOARD ELEMENT SELECTORS ---
    const settingsModal = document.getElementById('settings-modal');
    const settingsBtn = document.getElementById('settings-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    const loader = document.getElementById('loader');
    const errorMessage = document.getElementById('error-message');
    const dashboardDataContainer = document.getElementById('dashboard-data');
    const summaryCardsContainer = document.getElementById('summary-cards');
    const debtorsUl = document.getElementById('debtors-ul');
    const creditorsUl = document.getElementById('creditors-ul');
    const bankUl = document.getElementById('bank-ul');
    const groupBalanceUl = document.getElementById('group-balance-ul');
    const allLedgersUl = document.getElementById('all-ledgers-ul');
    const stockItemsUl = document.getElementById('stock-items-ul');
    const ledgerDetailsModal = document.getElementById('ledger-details-modal');
    const ledgerDetailsTitle = document.getElementById('ledger-details-title');
    const ledgerDetailsUl = document.getElementById('ledger-details-ul');
    const voucherDetailsModal = document.getElementById('voucher-details-modal');
    const voucherDetailsTitle = document.getElementById('voucher-details-title');
    const voucherListContainer = document.getElementById('voucher-list-container');
    const companySelector = document.getElementById('company-selector');
    const voucherFilterControls = document.getElementById('voucher-filter-controls');
    const voucherSearchInput = document.getElementById('voucher-search-input');
    const voucherFromDateInput = document.getElementById('voucher-from-date');
    const voucherToDateInput = document.getElementById('voucher-to-date');
    const voucherApplyFilterBtn = document.getElementById('voucher-apply-filter-btn');
    const voucherTotalFooter = document.getElementById('voucher-total-footer');
    const fromDateInput = document.getElementById('from-date');
    const toDateInput = document.getElementById('to-date');
    const applyDateBtn = document.getElementById('apply-date-btn');
    const salesPeriodicTable = document.getElementById('sales-periodic-table');
    const receiptPeriodicTable = document.getElementById('receipt-periodic-table');

    // --- BILLS RECEIVABLE MODAL ---
    const billsReceivableModal = document.getElementById('bills-receivable-modal');
    const billsReceivableContainer = document.getElementById('bills-receivable-container');
    const billsTotalAmount = document.getElementById('bills-total-amount');
    const billSearchInput = document.getElementById('bill-search-input');
    const billFromDateInput = document.getElementById('bill-from-date');
    const billToDateInput = document.getElementById('bill-to-date');
    const billFilterBtn = document.getElementById('bill-filter-btn');


    // --- PROGRESS BAR SELECTORS ---
    const progressOverlay = document.getElementById('progress-overlay');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');

    // --- CREATE PARTY MODAL SELECTORS ---
    const createPartyModal = document.getElementById('create-party-modal');
    const createPartyForm = document.getElementById('create-party-form');
    const savePartyBtn = document.getElementById('save-party-btn');
    const createPartyMessage = document.getElementById('create-party-message');


    // --- CONFIGURATION & GLOBAL STATE ---
    // The port (3000) must match the one in your server.js
const BACKEND_URL = 'http://localhost:3000/api/tally-request';
    let TALLY_SETTINGS = {};
    let MASTER_LEDGER_LIST = [];
    let MASTER_DEBTORS_LIST = [];
    let MASTER_CREDITORS_LIST = [];
    let MASTER_BANK_ACCOUNTS_LIST = [];
    let MASTER_STOCK_ITEMS_LIST = [];
    let MASTER_AGGREGATED_GROUPS_LIST = [];
    let MASTER_BILLS_RECEIVABLE_LIST = [];
    let MASTER_BILLS_PAYABLE_LIST = [];
    let CURRENTLY_DISPLAYED_BILLS = [];
    let MASTER_SALES_VOUCHERS = [];
    let MASTER_RECEIPT_VOUCHERS = [];
    let MASTER_PAYMENT_VOUCHERS = [];
    let MASTER_PURCHASE_VOUCHERS = [];
    let CURRENT_VOUCHER_LIST = [];

    // --- SUPABASE CONFIGURATION ---
    const SUPABASE_URL = 'https://fiuveeclquvgauzgrjuk.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpdXZlZWNscXV2Z2F1emdyanVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc1ODQxMTQsImV4cCI6MjA3MzE2MDExNH0.ZySEBcUQl71E3-6e6vBYvon3Alx6f0HREsyOc1akv3U';
    let supabaseClient = null;

    // =================================================================
    // ALL HELPER & UI FUNCTIONS (DECLARED FIRST TO PREVENT ERRORS)
    // =================================================================

    const openModal = (modal) => {
        if (!modal) return;
        modal.classList.add('visible');
        document.body.classList.add('modal-open');
    };

    const closeModal = (modal) => {
        if (!modal) return;
        modal.classList.remove('visible');
        document.body.classList.remove('modal-open');
    };

    const getListPlaceholder = (message = "Loading...") => `<li>${message}</li>`;
    
    const populateList = (element, list, message, formatter) => {
        element.innerHTML = (!list || list.length === 0) ? `<li>${message}</li>` : list.map(formatter).join('');
    };

    const renderGroupBalanceList = (list) => {
        populateList(groupBalanceUl, list, "No groups found.", item => `<li data-groupname="${item.NAME.replace(/"/g, '\"')}"><span>${item.NAME}</span><span class="amount ${item.totalBalance >= 0 ? 'dr' : 'cr'}">${formatCurrency(Math.abs(item.totalBalance), true)} ${item.totalBalance >= 0 ? 'Dr' : 'Cr'}</span></li>`);
    };
    
    const showState = (state) => {
        loader.style.display = (state === 'loading') ? 'block' : 'none';
        progressOverlay.style.display = 'none';
        errorMessage.style.display = (state === 'error') ? 'block' : 'none';
        dashboardDataContainer.style.display = (state === 'success') ? 'block' : 'none';
    };

    const formatCurrency = (number, showZero = false) => {
        if (number === 0 && !showZero) return '--';
        if (isNaN(number)) number = 0;
        return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(number);
    };
    
    const formatDateForTally = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = date.getDate();
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = months[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const parseTallyDate = (tallyDateString) => {
        if (!tallyDateString || typeof tallyDateString !== 'string') return null;
        try {
            if (tallyDateString.includes('-')) {
                const parts = tallyDateString.split('-');
                if (parts.length === 3) {
                    const day = parseInt(parts[0], 10);
                    const monthStr = parts[1];
                    let year = parseInt(parts[2], 10);
                    // Handle 2-digit year
                    if (year < 100) {
                         year += 2000;
                    }
                    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                    const month = months.indexOf(monthStr);
                    if (day && month !== -1 && year) {
                        return new Date(year, month, day);
                    }
                }
            }
            if (tallyDateString.length === 8) { // YYYYMMDD format
                const year = parseInt(tallyDateString.substring(0, 4), 10);
                const month = parseInt(tallyDateString.substring(4, 6), 10) - 1;
                const day = parseInt(tallyDateString.substring(6, 8), 10);
                return new Date(year, month, day);
            }
            return null;
        } catch (e) {
            console.error("Failed to parse date string:", tallyDateString, e);
            return null;
        }
    };


    const ledgerFormatter = (item) => {
        const amount = item.parsedAmount;
        const isCr = amount >= 0;
        const safeLedgerName = item.NAME.replace(/"/g, '\"');
        return `<li class="clickable-ledger" data-ledgername="${safeLedgerName}">
                    <span>${item.NAME}</span>
                    <span class="amount ${isCr ? 'cr' : 'dr'}">${formatCurrency(Math.abs(amount), true)} ${isCr ? 'Cr' : 'Dr'}</span>
                </li>`;
    };
    
    const renderTabularVouchers = (vouchers) => {
        if (!vouchers || vouchers.length === 0) {
            voucherListContainer.innerHTML = `<div class="no-items-msg"><p>No vouchers found for this ledger.</p></div>`;
            voucherTotalFooter.style.display = 'none';
            return;
        }

        let runningBalance = 0;
        let totalDebit = 0;
        let totalCredit = 0;
        
        const rowsHtml = vouchers.map(v => {
            runningBalance += (v.credit - v.debit);
            totalDebit += v.debit;
            totalCredit += v.credit;
            return `
            <div class="voucher-ledger-table-row">
                <span>${v.date}</span>
                <span>${v.particulars}</span>
                <span>${v.voucherType}</span>
                <span>${v.voucherNumber}</span>
                <span class="amount dr">${v.debit > 0 ? formatCurrency(v.debit, true) : ''}</span>
                <span class="amount cr">${v.credit > 0 ? formatCurrency(v.credit, true) : ''}</span>
                <span class="amount ${runningBalance >= 0 ? 'cr' : 'dr'}">
                    ${formatCurrency(Math.abs(runningBalance), true)} ${runningBalance >= 0 ? 'Cr' : 'Dr'}
                </span>
            </div>`;
        }).join('');
        
        const headerHtml = `
            <div class="voucher-ledger-table-header">
                <span>Date</span>
                <span>Particulars</span>
                <span>Vch Type</span>
                <span>Vch No.</span>
                <span>Debit</span>
                <span>Credit</span>
                <span>Balance</span>
            </div>`;

        voucherListContainer.innerHTML = headerHtml + rowsHtml;

        voucherTotalFooter.innerHTML = `
            <span class="total-label">Current Total:</span>
            <span class="amount dr">${formatCurrency(totalDebit, true)}</span>
            <span class="amount cr">${formatCurrency(totalCredit, true)}</span>
            <span></span>`; 
        voucherTotalFooter.className = 'voucher-ledger-total-footer';
        voucherTotalFooter.style.display = 'grid';
    };

    const renderSimpleVoucherList = (vouchers) => {
        if (!vouchers || vouchers.length === 0) {
            voucherListContainer.innerHTML = `<div class="no-items-msg" style="padding: 2rem; text-align: center;"><p>No vouchers match your criteria.</p></div>`;
            voucherTotalFooter.style.display = 'none';
            return;
        }
    
        const rowsHtml = vouchers.map(v => `
            <div class="voucher-list-table-row">
                <span>${v.date ? v.date.toLocaleDateString('en-GB') : 'N/A'}</span>
                <span>${v.partyLedgerName}</span>
                <span>${v.voucherTypeName}</span>
                <span>${v.voucherNumber}</span>
                <span class="amount cr">${formatCurrency(Math.abs(v.amount), true)}</span>
            </div>`
        ).join('');
    
        const headerHtml = `
            <div class="voucher-list-table-header">
                <span>Date</span>
                <span>Party Name</span>
                <span>Vch Type</span>
                <span>Vch No.</span>
                <span>Amount</span>
            </div>`;
    
        voucherListContainer.innerHTML = headerHtml + rowsHtml;
        const total = vouchers.reduce((sum, v) => sum + Math.abs(v.amount), 0);
        voucherTotalFooter.innerHTML = `
            <span class="total-label">Filtered Total:</span>
            <span class="amount cr">${formatCurrency(total, true)}</span>`;
        voucherTotalFooter.className = 'voucher-list-total-footer';
        voucherTotalFooter.style.display = 'grid';
    };

    const calculatePeriodicTotals = (voucherList) => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        const weekStart = new Date(today);
        weekStart.setDate(weekStart.getDate() - today.getDay());

        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

        const quarter = Math.floor(today.getMonth() / 3);
        const quarterStart = new Date(today.getFullYear(), quarter * 3, 1);

        const yearStart = new Date(today.getFullYear(), 0, 1);

        const totals = {
            today: 0,
            yesterday: 0,
            week: 0,
            month: 0,
            quarter: 0,
            year: 0
        };

        voucherList.forEach(v => {
            if (!v.date) return;
            const amount = Math.abs(v.amount);
            if (v.date >= today) totals.today += amount;
            if (v.date >= yesterday && v.date < today) totals.yesterday += amount;
            if (v.date >= weekStart) totals.week += amount;
            if (v.date >= monthStart) totals.month += amount;
            if (v.date >= quarterStart) totals.quarter += amount;
            if (v.date >= yearStart) totals.year += amount;
        });

        return totals;
    };

    const renderPeriodicTable = (tableId, data) => {
        const table = document.getElementById(tableId);
        if(!table) return;
        Object.keys(data).forEach(period => {
            const cell = table.querySelector(`td[data-period="${period}"]`);
            if (cell) cell.textContent = formatCurrency(data[period], true);
        });
    };

    // =================================================================
    // MAIN LOGIC FUNCTIONS
    // =================================================================

    const showCreatePartyMessage = (message, isSuccess = false) => {
        createPartyMessage.textContent = message;
        createPartyMessage.className = 'feedback-display visible';
        createPartyMessage.classList.add(isSuccess ? 'success' : 'error');
    };
    const hideCreatePartyMessage = () => createPartyMessage.classList.remove('visible');
    
    const handleCreatePartySubmit = async (event) => {
        event.preventDefault();
        hideCreatePartyMessage();
        const newPartyNameInput = document.getElementById('new-party-name');
        const newPartyName = newPartyNameInput.value.trim();
        if (!newPartyName) {
            showCreatePartyMessage("Customer name cannot be empty.", false);
            return;
        }
        
        savePartyBtn.disabled = true;
        savePartyBtn.textContent = 'Saving...';
        
        const ledgerData = { name: newPartyName, parent: 'Sundry Debtors' };
        const result = await TallyImporter.importLedger(ledgerData);

        if (result.success) {
            showCreatePartyMessage("Customer created successfully!", true);
            setTimeout(() => {
                closeModal(createPartyModal);
                newPartyNameInput.value = '';
            }, 1500);

        } else {
            showCreatePartyMessage(`Error: ${result.message}`, false);
        }
        
        savePartyBtn.disabled = false;
        savePartyBtn.textContent = 'Save to Tally';
    };

    const showLoginError = (message) => {
        loginErrorMessage.textContent = message;
        loginErrorMessage.classList.add('visible');
    };
    const hideLoginError = () => loginErrorMessage.classList.remove('visible');

    try {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error("Supabase URL/Key is not set.");
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {
        console.error("Supabase initialization failed:", e.message);
        showLoginError("Application configuration error. Could not connect to authentication service.");
    }

    const handleLogin = async (event) => {
        event.preventDefault();
        hideLoginError();
        loginButton.disabled = true;
        loginButton.textContent = 'Signing In...';
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        if (!supabaseClient) {
            showLoginError("Authentication service is not available.");
            loginButton.disabled = false;
            loginButton.textContent = 'Sign In';
            return;
        }

        const { data: { user }, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) {
            showLoginError(error.message);
            loginButton.disabled = false;
            loginButton.textContent = 'Sign In';
            return;
        }
        if (user) await checkUserStatusAndLaunch(user);
    };

    const checkUserStatusAndLaunch = async (user) => {
        const { data, error } = await supabaseClient.from('profiles').select('is_active').eq('user_id', user.id).single();

        if (error || !data) {
            showLoginError("Could not retrieve your profile. Please contact support.");
            await supabaseClient.auth.signOut();
            return;
        }

        if (data.is_active) {
            loginPage.style.display = 'none';
            appContainer.style.display = 'block';
            initializeDashboard();
        } else {
            showLoginError("Your subscription has expired or your account is inactive. Please contact support.");
            await supabaseClient.auth.signOut();
        }
    };

    const handleLogout = async () => {
        if (supabaseClient) await supabaseClient.auth.signOut();
        window.location.reload();
    };

    // --- TALLY XML REQUEST BUILDERS ---

    const createCompanyDetailsRequestXml = (companyName) => {
        return `<ENVELOPE>
            <HEADER>
                <VERSION>1</VERSION>
                <TALLYREQUEST>Export</TALLYREQUEST>
                <TYPE>Object</TYPE>
                <SUBTYPE>Company</SUBTYPE>
                <ID TYPE="Name">${companyName}</ID>
            </HEADER>
            <BODY>
                <DESC>
                    <STATICVARIABLES>
                        <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                    </STATICVARIABLES>
                    <FETCHLIST>
                        <FETCH>StateName</FETCH>
                        <FETCH>PINCode</FETCH>
                        <FETCH>GSTRegNo</FETCH>
                    </FETCHLIST>
                </DESC>
            </BODY>
        </ENVELOPE>`;
    };

    const createCustomSalesRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_VchSales</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_VchSales">
                    <FORMS>Mac_VchSales</FORMS>
                    <TITLE>"List of Vouchers"</TITLE>
                  </REPORT>
        
                  <FORM NAME="Mac_VchSales">
                    <PART>Mac_VchSales</PART>
                  </FORM>
        
                  <PART NAME="Mac_VchSales">
                    <LINE>Mac_VchSales</LINE>
                    <REPEAT>Mac_VchSales : Mac_VchSales</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
        
                  <LINE NAME="Mac_VchSales">
                    <XMLTag>Voucher</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
        
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  
                  <COLLECTION NAME="Mac_VchSales">
                    <TYPE>Vouchers:VoucherType</TYPE>
                    <Childof>$$VchTypeSales</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                    <Filter>IsRegularVoucher</Filter>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomCashGroupRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_GroupCash</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_GroupCash">
                    <FORMS>Mac_GroupCash</FORMS>
                    <TITLE>"List of Group"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_GroupCash">
                    <PART>Mac_GroupCash</PART>
                  </FORM>
                  <PART NAME="Mac_GroupCash">
                    <LINE>Mac_GroupCash</LINE>
                    <REPEAT>Mac_GroupCash : Mac_GroupCash</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_GroupCash">
                    <XMLTag>Group</XMLTag>
                    <FIELD>Mac_GroupCashName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_GroupCashName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_GroupCash" ISMODIFY="No" ISFIXED="No" ISINITIALIZE="No" ISOPTION="No" ISINTERNAL="No">
                    <TYPE>Group</TYPE>
                    <CHILDOF>$$GroupCash</CHILDOF>
                    <BELONGSTO>Yes</BELONGSTO>
                    <Fetch>Name, ClosingBalance</Fetch>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomBankGroupRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_GroupBank</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_GroupBank">
                    <FORMS>Mac_GroupBank</FORMS>
                    <TITLE>"List of Group"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_GroupBank">
                    <PART>Mac_GroupBank</PART>
                  </FORM>
                  <PART NAME="Mac_GroupBank">
                    <LINE>Mac_GroupBank</LINE>
                    <REPEAT>Mac_GroupBank : Mac_GroupBank</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_GroupBank">
                    <XMLTag>Group</XMLTag>
                    <FIELD>Mac_GroupBankName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_GroupBankName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_GroupBank" ISMODIFY="No" ISFIXED="No" ISINITIALIZE="No" ISOPTION="No" ISINTERNAL="No">
                    <TYPE>Group</TYPE>
                    <CHILDOF>$$GroupBank</CHILDOF>
                    <BELONGSTO>Yes</BELONGSTO>
                    <Fetch>Name, ClosingBalance</Fetch>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomDebtorsRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_DebtorsLedger</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_DebtorsLedger">
                    <FORMS>Mac_DebtorLedgers</FORMS>
                    <TITLE>"List of Ledgers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_DebtorLedgers">
                    <PART>Mac_DebtorLedgers</PART>
                  </FORM>
                  <PART NAME="Mac_DebtorLedgers">
                    <LINE>Mac_DebtorLedgers</LINE>
                    <REPEAT>Mac_DebtorLedgers : Mac_DebtorLedgers</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_DebtorLedgers">
                    <XMLTag>Ledger</XMLTag>
                    <FIELD>Mac_LedgerName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_LedgerName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_DebtorLedgers">
                    <TYPE>Ledger</TYPE>
                    <Childof>$$GroupSundryDebtors</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <FETCHLIST>
                      <FETCH>Name</FETCH>
                      <FETCH>ClosingBalance</FETCH>
                    </FETCHLIST>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomCreditorsRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_CreditorLedger</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_CreditorLedger">
                    <FORMS>Mac_CreditorLedgers</FORMS>
                    <TITLE>"List of Ledgers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_CreditorLedgers">
                    <PART>Mac_CreditorLedgers</PART>
                  </FORM>
                  <PART NAME="Mac_CreditorLedgers">
                    <LINE>Mac_CreditorLedgers</LINE>
                    <REPEAT>Mac_CreditorLedgers : Mac_CreditorLedgers</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_CreditorLedgers">
                    <XMLTag>Ledger</XMLTag>
                    <FIELD>Mac_LedgerName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_LedgerName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_CreditorLedgers">
                    <TYPE>Ledger</TYPE>
                    <Childof>$$GroupSundryCreditors</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <FETCHLIST>
                      <FETCH>Name</FETCH>
                      <FETCH>ClosingBalance</FETCH>
                    </FETCHLIST>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomVoucherRequestXml = (ledgerName, companyName, fromDateTally, toDateTally) => {
        const sanitizedLedgerName = ledgerName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_LedgerReport</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_LedgerReport">
                    <FORMS>Mac_LedgerReport</FORMS>
                    <TITLE>"List of Ledgers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_LedgerReport">
                    <PART>Mac_LedgerReport</PART>
                  </FORM>
                  <PART NAME="Mac_LedgerReport">
                    <LINE>Mac_LedgerReport</LINE>
                    <REPEAT>Mac_LedgerReport : Mac_LedgerReport</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_LedgerReport">
                    <XMLTag>Ledger</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_LedgerReport">
                    <TYPE>Vouchers:Ledger</TYPE>
                    <Childof>${sanitizedLedgerName}</Childof>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomGroupRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_Group</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_Group">
                    <FORMS>Mac_Group</FORMS>
                    <TITLE>"List of Group"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_Group">
                    <PART>Mac_Group</PART>
                  </FORM>
                  <PART NAME="Mac_Group">
                    <LINE>Mac_Group</LINE>
                    <REPEAT>Mac_Group : Mac_Group</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_Group">
                    <XMLTag>Ledger</XMLTag>
                    <FIELD>Mac_GroupName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_GroupName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_Group">
                    <TYPE>Group</TYPE>
                      <FETCH>Name, ClosingBalance</FETCH>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomStockRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_StockItem</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_StockItem">
                    <FORMS>Mac_StockItem</FORMS>
                    <TITLE>"List of Stock Items"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_StockItem">
                    <PART>Mac_StockItem</PART>
                  </FORM>
                  <PART NAME="Mac_StockItem">
                    <LINE>Mac_StockItem</LINE>
                    <REPEAT>Mac_StockItem : Mac_StockItem</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_StockItem">
                    <XMLTag>StockItem</XMLTag>
                    <FIELD>Mac_StockItemName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                    <FIELD>Mac_ClosingValue</FIELD>
                    <FIELD>Mac_StandardRate</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_StockItemName"><SET>$Name</SET><XMLTag>Name</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingValue"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingValue</SET><XMLTag>ClosingValue</XMLTag></FIELD>
                  <FIELD NAME="Mac_StandardRate"><SET>$StdSellingPrice</SET><XMLTag>StandardRate</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_StockItem">
                    <TYPE>StockItem</TYPE>
                    <Fetch>Name, ClosingBalance, ClosingValue, StdSellingPrice</Fetch>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomReceivablesRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
            <HEADER>
                <VERSION>1</VERSION>
                <TALLYREQUEST>EXPORT</TALLYREQUEST>
                <TYPE>Data</TYPE>
                <ID>Mac_Receivables</ID>
            </HEADER>
            <BODY>
                <DESC>
                <STATICVARIABLES>
                    <SVCurrentCompany>${companyName}</SVCurrentCompany>
                    <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                    <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                    <SVToDate Type="Date">${toDateTally}</SVToDate>
                </STATICVARIABLES>
                <TDL>
                    <TDLMESSAGE>
                    <REPORT NAME="Mac_Receivables">
                        <FORMS>Mac_Receivables</FORMS>
                        <TITLE>Receivables</TITLE>
                    </REPORT>

                    <FORM NAME="Mac_Receivables">
                        <PART>Mac_Receivables</PART>
                    </FORM>

                    <PART NAME="Mac_Receivables">
                        <LINE>Mac_Receivables</LINE>
                        <REPEAT>Mac_Receivables : Mac_Receivables</REPEAT>
                        <Scroll>Vertical</Scroll>            
                    </PART>

                    <LINE NAME="Mac_Receivables">
                        <XMLTag>Bill</XMLTag>
                        <FIELD>Mac_BillDate</FIELD>
                        <FIELD>Mac_BillName</FIELD>
                        <FIELD>Mac_PartyName</FIELD>
                        <FIELD>Mac_ClosingBalance</FIELD>
                        <FIELD>Mac_DueDate</FIELD>
                        <FIELD>Mac_OverdueBalance</FIELD>
                    </LINE>

                    <FIELD NAME="Mac_BillDate"><SET>$BillDate</SET><XMLTag>Date</XMLTag></FIELD>
                    <FIELD NAME="Mac_BillName"><SET>$Name</SET><XMLTag>BillNo</XMLTag></FIELD>
                    <FIELD NAME="Mac_PartyName"><SET>$LedgerName</SET><XMLTag>PartyName</XMLTag></FIELD>
                    <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                    <FIELD NAME="Mac_DueDate"><SET>$$DueDateByDate:$CreditPeriod</SET><XMLTag>DueDate</XMLTag></FIELD>
                    <FIELD NAME="Mac_OverdueBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$OverdueBalance</SET><XMLTag>OverdueBalance</XMLTag></FIELD>                            
                    <COLLECTION NAME="Mac_Receivables">
                        <TYPE>Bill</TYPE>
                        <FETCH>*, *.*, Name, ClosingBalance, LedgerName, BillDate, CreditPeriod</FETCH>
                        <Compute>OverdueBalance:If @@Mac_OverdueBalance then $ClosingBalance Else 0</Compute>
                        <Filter>IsReceivable</Filter>
                    </COLLECTION>
                    <System Type="Formula" Name="Mac_OverdueBalance">$$Date:"${toDateTally}">$$DueDateByDate:$CreditPeriod</System>
                    </TDLMESSAGE>
                </TDL>
                </DESC>
            </BODY>
            </ENVELOPE>`;
    };


    const createCustomPayablesRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_Payables</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_Payables">
                    <FORMS>Mac_Payables</FORMS>
                    <TITLE>Payables</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_Payables">
                    <PART>Mac_Payables</PART>
                  </FORM>
                  <PART NAME="Mac_Payables">
                    <LINE>Mac_Payables</LINE>
                    <REPEAT>Mac_Payables : Mac_Payables</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_Payables">
                    <XMLTag>Bill</XMLTag>
                    <FIELD>Mac_BillDate</FIELD>
                    <FIELD>Mac_BillName</FIELD>
                    <FIELD>Mac_PartyName</FIELD>
                    <FIELD>Mac_ClosingBalance</FIELD>
                    <FIELD>Mac_DueDate</FIELD>
                    <FIELD>Mac_OverdueBalance</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_BillDate"><SET>$BillDate</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_BillName"><SET>$Name</SET><XMLTag>BillNo</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyName"><SET>$LedgerName</SET><XMLTag>PartyName</XMLTag></FIELD>
                  <FIELD NAME="Mac_ClosingBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$ClosingBalance</SET><XMLTag>ClosingBalance</XMLTag></FIELD>
                  <FIELD NAME="Mac_DueDate"><SET>$$DueDateByDate:$CreditPeriod</SET><XMLTag>DueDate</XMLTag></FIELD>
                  <FIELD NAME="Mac_OverdueBalance"><Type>Amount</Type><Format>CrDr</Format><SET>$OverdueBalance</SET><XMLTag>OverdueBalance</XMLTag></FIELD>                            
                  <COLLECTION NAME="Mac_Payables">
                    <TYPE>Bill</TYPE>
                      <FETCH>*, *.*, Name, ClosingBalance, LedgerName, BillDate, CreditPeriod</FETCH>
                      <Compute>OverdueBalance:If @@Mac_OverdueBalance then $ClosingBalance Else 0</Compute>
                      <Filter>IsPayable</Filter>
                  </COLLECTION>
                  <System Type="Formula" Name="Mac_OverdueBalance">$$Date:"${toDateTally}">$$DueDateByDate:$CreditPeriod</System>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomPurchaseRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_VchPurchase</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_VchPurchase">
                    <FORMS>Mac_VchPurchase</FORMS>
                    <TITLE>"List of Vouchers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_VchPurchase">
                    <PART>Mac_VchPurchase</PART>
                  </FORM>
                  <PART NAME="Mac_VchPurchase">
                    <LINE>Mac_VchPurchase</LINE>
                    <REPEAT>Mac_VchPurchase : Mac_VchPurchase</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_VchPurchase">
                    <XMLTag>Voucher</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_VchPurchase">
                    <TYPE>Vouchers:VoucherType</TYPE>
                    <Childof>$$VchTypePurchase</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                    <Filter>IsRegularVoucher</Filter>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomReceiptRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_VchReceipt</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_VchReceipt">
                    <FORMS>Mac_VchReceipt</FORMS>
                    <TITLE>"List of Vouchers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_VchReceipt">
                    <PART>Mac_VchReceipt</PART>
                  </FORM>
                  <PART NAME="Mac_VchReceipt">
                    <LINE>Mac_VchReceipt</LINE>
                    <REPEAT>Mac_VchReceipt : Mac_VchReceipt</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_VchReceipt">
                    <XMLTag>Voucher</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_VchReceipt">
                    <TYPE>Vouchers:VoucherType</TYPE>
                    <Childof>$$VchTypeReceipt</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                    <Filter>IsRegularVoucher</Filter>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createCustomPaymentRequestXml = (companyName, fromDateTally, toDateTally) => {
        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>Mac_VchPayment</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="Mac_VchPayment">
                    <FORMS>Mac_VchPayment</FORMS>
                    <TITLE>"List of Vouchers"</TITLE>
                  </REPORT>
                  <FORM NAME="Mac_VchPayment">
                    <PART>Mac_VchPayment</PART>
                  </FORM>
                  <PART NAME="Mac_VchPayment">
                    <LINE>Mac_VchPayment</LINE>
                    <REPEAT>Mac_VchPayment : Mac_VchPayment</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="Mac_VchPayment">
                    <XMLTag>Voucher</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  <COLLECTION NAME="Mac_VchPayment">
                    <TYPE>Vouchers:VoucherType</TYPE>
                    <Childof>$$VchTypePayment</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                    <Filter>IsRegularVoucher</Filter>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };

    const createCustomVoucherListRequestXml = (voucherType, companyName, fromDateTally, toDateTally) => {
        let reportId = '';
        let tallyVchType = '';

        switch(voucherType) {
            case 'Sales':
                reportId = 'Mac_VchSales';
                tallyVchType = '$$VchTypeSales';
                break;
            case 'Purchase':
                reportId = 'Mac_VchPurchase';
                tallyVchType = '$$VchTypePurchase';
                break;
            case 'Receipt':
                reportId = 'Mac_VchReceipt';
                tallyVchType = '$$VchTypeReceipt';
                break;
            case 'Payment':
                reportId = 'Mac_VchPayment';
                tallyVchType = '$$VchTypePayment';
                break;
            default:
                return ''; 
        }

        return `<ENVELOPE>
          <HEADER>
            <VERSION>1</VERSION>
            <TALLYREQUEST>EXPORT</TALLYREQUEST>
            <TYPE>Data</TYPE>
            <ID>${reportId}</ID>
          </HEADER>
          <BODY>
            <DESC>
              <STATICVARIABLES>
                <SVCurrentCompany>${companyName}</SVCurrentCompany>
                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                <SVFromDate Type="Date">${fromDateTally}</SVFromDate>
                <SVToDate Type="Date">${toDateTally}</SVToDate>
              </STATICVARIABLES>
              <TDL>
                <TDLMESSAGE>
                  <REPORT NAME="${reportId}">
                    <FORMS>${reportId}</FORMS>
                    <TITLE>"List of Vouchers"</TITLE>
                  </REPORT>
                  <FORM NAME="${reportId}">
                    <PART>${reportId}</PART>
                  </FORM>
                  <PART NAME="${reportId}">
                    <LINE>${reportId}</LINE>
                    <REPEAT>${reportId} : ${reportId}</REPEAT>
                    <Scroll>Vertical</Scroll>            
                  </PART>
                  <LINE NAME="${reportId}">
                    <XMLTag>Voucher</XMLTag>
                    <FIELD>Mac_Date</FIELD>
                    <FIELD>Mac_PartyLedgerName</FIELD>
                    <FIELD>Mac_VoucherTypeName</FIELD>
                    <FIELD>Mac_VoucherNumber</FIELD>
                    <FIELD>Mac_Amount</FIELD>
                  </LINE>
                  <FIELD NAME="Mac_Date"><SET>$Date</SET><XMLTag>Date</XMLTag></FIELD>
                  <FIELD NAME="Mac_PartyLedgerName"><SET>$PartyLedgerName</SET><XMLTag>PartyLedgerName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherTypeName"><SET>$VoucherTypeName</SET><XMLTag>VoucherTypeName</XMLTag></FIELD>
                  <FIELD NAME="Mac_VoucherNumber"><SET>$VoucherNumber</SET><XMLTag>VoucherNumber</XMLTag></FIELD>
                  <FIELD NAME="Mac_Amount"><Type>Amount</Type><Format>CrDr</Format><SET>$Amount</SET><XMLTag>Amount</XMLTag></FIELD>
                  <COLLECTION NAME="${reportId}">
                    <TYPE>Vouchers:VoucherType</TYPE>
                    <Childof>${tallyVchType}</Childof>
                    <BelongsTo>Yes</BelongsTo>
                    <Fetch>*.*, LedgerEntries.*</Fetch>
                    <Filter>IsRegularVoucher</Filter>
                  </COLLECTION>
                </TDLMESSAGE>
              </TDL>
            </DESC>
          </BODY>
        </ENVELOPE>`;
    };
    
    const createRequestXml = (collectionName, type, fetchFields, filter, fromDateTally = null, toDateTally = null, companyName = null) => {
        const dateVariables = (fromDateTally && toDateTally)
            ? `<SVFROMDATE TYPE="Date">${fromDateTally}</SVFROMDATE><SVTODATE TYPE="Date">${toDateTally}</SVTODATE>`
            : '';
        const companyVariable = companyName ? `<SVCURRENTCOMPANY>${companyName}</SVCURRENTCOMPANY>` : '';

        return `<ENVELOPE>
                    <HEADER>
                        <VERSION>1</VERSION>
                        <TALLYREQUEST>Export</TALLYREQUEST>
                        <TYPE>Collection</TYPE>
                        <ID>${collectionName}</ID>
                    </HEADER>
                    <BODY>
                        <DESC>
                            <STATICVARIABLES>
                                <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
                                ${companyVariable}
                                ${dateVariables}
                            </STATICVARIABLES>
                            <TDL>
                                <TDLMESSAGE>
                                    <COLLECTION NAME="${collectionName}" ISMODIFY="No">
                                        <TYPE>${type}</TYPE>
                                        <FETCH>${fetchFields}</FETCH>
                                        ${filter ? `<CHILDOF>${filter}</CHILDOF>` : ''}
                                    </COLLECTION>
                                </TDLMESSAGE>
                            </TDL>
                        </DESC>
                    </BODY>
                </ENVELOPE>`;
    };
    
    const createCompanyListRequestXml = () => `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Data</TYPE><ID>List of Companies</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES><TDL><TDLMESSAGE><REPORT NAME="List of Companies"><FORMS>List of Companies</FORMS></REPORT><FORM NAME="List of Companies"><PARTS>List of Companies</PARTS></FORM><PART NAME="List of Companies"><LINES>List of Companies</LINES><REPEAT>List of Companies : Company</REPEAT><SCROLLED>Vertical</SCROLLED></PART><LINE NAME="List of Companies"><FIELDS>Company Name</FIELDS></LINE><FIELD NAME="Company Name"><SET>$Name</SET></FIELD></TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`;
    
    // --- API & PARSING LOGIC ---
    
    async function makeApiRequest(xmlBody) {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error || !session) {
            // If we can't even get a session, the user is logged out.
            handleLogout(); 
            throw new Error("Authentication error: Your session has expired. Please log in again.");
        }
        
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ xmlBody }),
        });

        // --- NEW: GRACEFUL 401 HANDLING ---
        if (response.status === 401) {
            // The token is invalid or expired. Force a logout.
            handleLogout();
            throw new Error("Your session has expired. You have been logged out.");
        }
        // --- END OF NEW CODE ---

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response.' }));
            throw new Error(errorData.error || `Request failed with status ${response.status}`);
        }
        return response.json();
    }

    /**
     * NEW: A wrapper for makeApiRequest that includes a retry mechanism.
     * @param {string} xmlBody The XML payload to send.
     * @param {number} retries The total number of attempts to make.
     * @param {number} delay The base delay between retries in milliseconds.
     * @returns {Promise<object>} The parsed JSON response.
     */
    const makeApiRequestWithRetry = async (xmlBody, retries = 3, delay = 1500) => {
        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                return await makeApiRequest(xmlBody);
            } catch (error) {
                console.warn(`API Request failed (Attempt ${attempt}/${retries}):`, error.message);
                if (attempt === retries) {
                    console.error("API Request failed after all retries.");
                    throw error; // Re-throw the error on the final attempt
                }
                // Wait for an increasing delay before the next attempt
                await new Promise(resolve => setTimeout(resolve, delay * attempt));
            }
        }
    };

    const parseCompanyListResponse = (response) => {
        try {
            const companyData = response?.ENVELOPE?.COMPANYNAME;
            if (!companyData) { return []; }
            const companies = Array.isArray(companyData) ? companyData : [companyData];
            return companies.map(c => (c.value || c || '').trim()).filter(Boolean);
        } catch (e) {
            console.error("Error parsing company list from TDL Report:", e);
            return [];
        }
    };

    const parseCompanyDetailsResponse = (response) => {
        const company = response?.ENVELOPE?.BODY?.DATA?.TALLYMESSAGE?.COMPANY;
        if (company) {
            return {
                state: company.STATENAME?.value || company.STATENAME || '',
                gstin: company.GSTREGNO?.value || company.GSTREGNO || '',
                pincode: company.PINCODE?.value || company.PINCODE || '',
            };
        }
        return null;
    };
    
    const parseTallyAmount = (amountValue) => {
        if (typeof amountValue !== 'string' || amountValue.trim() === '') return 0.0;
        const numericPart = parseFloat(amountValue);
        return isNaN(numericPart) ? 0.0 : numericPart;
    };
    
    const parseCustomVoucherAmountResponse = (response) => {
        let total = 0;
        const envelope = response?.ENVELOPE;
        if (envelope?.VOUCHER) {
            const vouchers = Array.isArray(envelope.VOUCHER) ? envelope.VOUCHER : [envelope.VOUCHER];
            total = vouchers.reduce((sum, voucher) => {
                const amount = voucher.AMOUNT?.value || voucher.AMOUNT;
                return sum + Math.abs(parseTallyAmount(String(amount || '0')));
            }, 0);
        }
        return total;
    };

    const parseCustomReceivablesResponse = (response) => {
        const result = { total: 0, list: [] };
        const envelope = response?.ENVELOPE;
    
        if (envelope?.BILL) {
            const bills = Array.isArray(envelope.BILL) ? envelope.BILL : [envelope.BILL];
            bills.forEach(bill => {
                const closingBalance = parseTallyAmount(bill.CLOSINGBALANCE?.value || bill.CLOSINGBALANCE);
                if (closingBalance === 0) return;

                const billDateStr = bill.DATE?.value || bill.DATE;
    
                result.list.push({
                    partyName: (bill.PARTYNAME?.value || bill.PARTYNAME || 'N/A').trim(),
                    billDate: (billDateStr || 'N/A').trim(),
                    parsedBillDate: parseTallyDate(billDateStr),
                    billNo: (bill.BILLNO?.value || bill.BILLNO || 'N/A').trim(),
                    dueDate: (bill.DUEDATE?.value || bill.DUEDATE || 'N/A').trim(),
                    amount: Math.abs(closingBalance),
                    overdueBalance: Math.abs(parseTallyAmount(bill.OVERDUEBALANCE?.value || bill.OVERDUEBALANCE || '0'))
                });
                result.total += Math.abs(closingBalance);
            });
        }
        return result;
    };


    const parseCustomPayablesResponse = (response) => {
        const result = { total: 0, list: [] };
        const envelope = response?.ENVELOPE;
    
        if (envelope?.BILL) {
            const bills = Array.isArray(envelope.BILL) ? envelope.BILL : [envelope.BILL];
            bills.forEach(bill => {
                const closingBalance = parseTallyAmount(bill.CLOSINGBALANCE?.value || bill.CLOSINGBALANCE);
                if (closingBalance === 0) return;

                const billDateStr = bill.DATE?.value || bill.DATE;
    
                result.list.push({
                    partyName: (bill.PARTYNAME?.value || bill.PARTYNAME || 'N/A').trim(),
                    billDate: (billDateStr || 'N/A').trim(),
                    parsedBillDate: parseTallyDate(billDateStr),
                    billNo: (bill.BILLNO?.value || bill.BILLNO || 'N/A').trim(),
                    dueDate: (bill.DUEDATE?.value || bill.DUEDATE || 'N/A').trim(),
                    amount: Math.abs(closingBalance),
                    overdueBalance: Math.abs(parseTallyAmount(bill.OVERDUEBALANCE?.value || bill.OVERDUEBALANCE || '0'))
                });
                result.total += Math.abs(closingBalance);
            });
        }
        return result;
    };
    
    const parseSimpleLedgerCollection = (response) => {
        const list = [];
        let total = 0;
        const collection = response?.ENVELOPE?.BODY?.DATA?.COLLECTION;
        if (collection?.LEDGER) {
            const ledgers = Array.isArray(collection.LEDGER) ? collection.LEDGER : [collection.LEDGER];
            ledgers.forEach(ledger => {
                const name = ledger.NAME;
                if (!name) return;
                const parsedAmount = parseTallyAmount(ledger.CLOSINGBALANCE?.value || ledger.CLOSINGBALANCE || '0');
                list.push({ NAME: name, parsedAmount });
                total += parsedAmount;
            });
        }
        return { list, total };
    };

    const parseCustomCashGroupResponse = (response) => {
        const group = response?.ENVELOPE?.GROUP;
        if (group && group.CLOSINGBALANCE) {
            return Math.abs(parseTallyAmount(group.CLOSINGBALANCE.value || group.CLOSINGBALANCE));
        }
        return 0;
    };
    
    const parseCustomBankGroupResponse = (response) => {
        const group = response?.ENVELOPE?.GROUP;
        if (group && group.CLOSINGBALANCE) {
            return Math.abs(parseTallyAmount(group.CLOSINGBALANCE.value || group.CLOSINGBALANCE));
        }
        return 0;
    };

    const parseCustomDebtorsResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.LEDGER) {
            const ledgers = Array.isArray(envelope.LEDGER) ? envelope.LEDGER : [envelope.LEDGER];
            ledgers.forEach(ledger => {
                const name = (ledger.NAME?.value || ledger.NAME || '').trim();
                if (name) {
                    list.push({
                        NAME: name,
                        parsedAmount: parseTallyAmount(ledger.CLOSINGBALANCE?.value || ledger.CLOSINGBALANCE),
                        PARENT: 'Sundry Debtors', 
                        ADDRESS: '',
                        STATENAME: ''
                    });
                }
            });
        }
        return { list };
    };

    const parseCustomCreditorsResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.LEDGER) {
            const ledgers = Array.isArray(envelope.LEDGER) ? envelope.LEDGER : [envelope.LEDGER];
            ledgers.forEach(ledger => {
                const name = (ledger.NAME?.value || ledger.NAME || '').trim();
                if (name) {
                    list.push({
                        NAME: name,
                        parsedAmount: parseTallyAmount(ledger.CLOSINGBALANCE?.value || ledger.CLOSINGBALANCE),
                        PARENT: 'Sundry Creditors'
                    });
                }
            });
        }
        return { list };
    };

    const parseCustomVoucherResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.LEDGER) {
            const vouchers = Array.isArray(envelope.LEDGER) ? envelope.LEDGER : [envelope.LEDGER];
            vouchers.forEach(v => {
                const amount = parseTallyAmount(v.AMOUNT?.value || v.AMOUNT);
                list.push({
                    date: (v.DATE?.value || v.DATE || 'N/A'),
                    particulars: (v.PARTYLEDGERNAME?.value || v.PARTYLEDGERNAME || '').trim(),
                    voucherType: (v.VOUCHERTYPENAME?.value || v.VOUCHERTYPENAME || '').trim(),
                    voucherNumber: (v.VOUCHERNUMBER?.value || v.VOUCHERNUMBER || '').trim(),
                    debit: amount < 0 ? Math.abs(amount) : 0,
                    credit: amount >= 0 ? amount : 0,
                });
            });
        }
        return list;
    };
    
    const parseCustomGroupResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.LEDGER) {
            const groups = Array.isArray(envelope.LEDGER) ? envelope.LEDGER : [envelope.LEDGER];
            groups.forEach(group => {
                const name = (group.NAME?.value || group.NAME || '').trim();
                if (name) {
                    list.push({
                        NAME: name,
                        totalBalance: parseTallyAmount(group.CLOSINGBALANCE?.value || group.CLOSINGBALANCE)
                    });
                }
            });
        }
        return list.filter(g => g.totalBalance !== 0).sort((a, b) => a.NAME.localeCompare(b.NAME));
    };

    // --- FIX STARTS HERE ---
    const parseCustomStockResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.STOCKITEM) {
            const items = Array.isArray(envelope.STOCKITEM) ? envelope.STOCKITEM : [envelope.STOCKITEM];
            items.forEach(item => {
                const name = (item.NAME?.value || item.NAME || '').trim();
                if (name) {
                    const rateNode = item.STANDARDRATE;
                    const rateValue = rateNode?.value || rateNode; // Handle cases where it's an object or a direct value
                    const standardRate = parseTallyAmount(String(rateValue || '0'));
                    
                    list.push({
                        NAME: name,
                        CLOSINGBALANCE: (item.CLOSINGBALANCE?.value || item.CLOSINGBALANCE || ''),
                        CLOSINGVALUE: Math.abs(parseTallyAmount(item.CLOSINGVALUE?.value || item.CLOSINGVALUE)),
                        standardRate: standardRate,
                    });
                }
            });
        }
        return list;
    };
    // --- FIX ENDS HERE ---
    
    const parseCustomVoucherListResponse = (response) => {
        const list = [];
        const envelope = response?.ENVELOPE;
        if (envelope?.VOUCHER) {
            const vouchers = Array.isArray(envelope.VOUCHER) ? envelope.VOUCHER : [envelope.VOUCHER];
            vouchers.forEach(v => {
                list.push({
                    date: parseTallyDate(v.DATE?.value || v.DATE),
                    partyLedgerName: (v.PARTYLEDGERNAME?.value || v.PARTYLEDGERNAME || 'N/A').trim(),
                    voucherTypeName: (v.VOUCHERTYPENAME?.value || v.VOUCHERTYPENAME || '').trim(),
                    voucherNumber: (v.VOUCHERNUMBER?.value || v.VOUCHERNUMBER || '').trim(),
                    amount: parseTallyAmount(v.AMOUNT?.value || v.AMOUNT)
                });
            });
        }
        return list.sort((a, b) => (b.date || 0) - (a.date || 0));
    };

    const parseLedgerCollection = (response) => {
        const list = [];
        const collection = response?.ENVELOPE?.BODY?.DATA?.COLLECTION;
        if (collection?.LEDGER) {
            const ledgers = Array.isArray(collection.LEDGER) ? collection.LEDGER : [collection.LEDGER];
            ledgers.forEach(ledger => {
                const name = (ledger.NAME?.value || ledger.NAME || '').trim();
                if (name) {
                    let fullAddress = '';
                    if (ledger.ADDRESS) {
                        const addressLines = Array.isArray(ledger.ADDRESS) ? ledger.ADDRESS : [ledger.ADDRESS];
                        fullAddress = addressLines.map(line => (line.value || line || '').trim()).join('\n');
                    }

                    list.push({
                        NAME: name,
                        PARENT: (ledger.PARENT?.value || ledger.PARENT || '').trim(),
                        parsedAmount: parseTallyAmount(ledger.CLOSINGBALANCE?.value),
                        ADDRESS: fullAddress,
                        STATENAME: (ledger.STATENAME?.value || ledger.STATENAME || '').trim()
                    });
                }
            });
        }
        return { list };
    };
    
    const fetchAndDisplayTallyData = async () => {
        if (!TALLY_SETTINGS.companyName) {
            errorMessage.textContent = 'Company not selected. Please select a company.';
            showState('error');
            return;
        }

        dashboardDataContainer.style.display = 'block';
        errorMessage.style.display = 'none';
        loader.style.display = 'none';
        progressOverlay.style.display = 'flex';
        progressBar.style.width = '0%';
        progressText.textContent = 'Fetching Financial Data... 0%';

        const cardPlaceholders = [
            { title: 'Total Receivables', class: 'receivables' }, { title: 'Total Payables', class: 'payables' },
            { title: 'Bank Accounts', class: 'bank' }, { title: 'Cash in Hand', class: 'cash' },
            { title: 'Total Sales', class: 'sales' }, { title: 'Total Purchase', class: 'purchase' },
            { title: 'Total Receipt', class: 'receipt' }, { title: 'Total Payments', class: 'payment' }
        ];
        summaryCardsContainer.innerHTML = cardPlaceholders.map((c, i) => `
            <div class="card ${c.class || ''}" id="card-${i}">
                <h3>${c.title}</h3><div class="amount"><div class="spinner" style="width:24px; height:24px; border-width: 3px; margin: 0;"></div></div>
            </div>`).join('');
        
        [debtorsUl, creditorsUl, bankUl, groupBalanceUl, allLedgersUl, stockItemsUl].forEach(ul => {
            ul.innerHTML = getListPlaceholder();
        });

        const companyName = TALLY_SETTINGS.companyName;
        const fromTally = formatDateForTally(fromDateInput.value);
        const toTally = formatDateForTally(toDateInput.value);
        
        const yearStartDate = new Date(new Date().getFullYear(), 0, 1);
        const fromTallyYear = formatDateForTally(yearStartDate);

        const requests = [
            { key: 'companyDetails', promise: makeApiRequestWithRetry(createCompanyDetailsRequestXml(companyName)), parser: parseCompanyDetailsResponse },
            { key: 'salesCardTotal', promise: makeApiRequestWithRetry(createCustomSalesRequestXml(companyName, fromTally, toTally)), parser: parseCustomVoucherAmountResponse },
            { key: 'salesListForTable', promise: makeApiRequestWithRetry(createCustomVoucherListRequestXml('Sales', companyName, fromTallyYear, toTally)), parser: parseCustomVoucherListResponse },
            { key: 'purchaseList', promise: makeApiRequestWithRetry(createCustomVoucherListRequestXml('Purchase', companyName, fromTally, toTally)), parser: parseCustomVoucherListResponse },
            { key: 'receiptCardTotal', promise: makeApiRequestWithRetry(createCustomReceiptRequestXml(companyName, fromTally, toTally)), parser: parseCustomVoucherAmountResponse },
            { key: 'receiptListForTable', promise: makeApiRequestWithRetry(createCustomVoucherListRequestXml('Receipt', companyName, fromTallyYear, toTally)), parser: parseCustomVoucherListResponse },
            { key: 'paymentList', promise: makeApiRequestWithRetry(createCustomVoucherListRequestXml('Payment', companyName, fromTally, toTally)), parser: parseCustomVoucherListResponse },
            { key: 'billsReceivable', promise: makeApiRequestWithRetry(createCustomReceivablesRequestXml(companyName, fromTally, toTally)), parser: parseCustomReceivablesResponse },
            { key: 'billsPayable', promise: makeApiRequestWithRetry(createCustomPayablesRequestXml(companyName, fromTally, toTally)), parser: parseCustomPayablesResponse },
            { key: 'bankTotal', promise: makeApiRequestWithRetry(createCustomBankGroupRequestXml(companyName, fromTally, toTally)), parser: parseCustomBankGroupResponse },
            { key: 'bankAccounts', promise: makeApiRequestWithRetry(createRequestXml('MBookBankLedger', 'Ledger', 'Name,ClosingBalance', '$$GroupBank', fromTally, toTally, companyName)), parser: parseSimpleLedgerCollection },
            { key: 'cashTotal', promise: makeApiRequestWithRetry(createCustomCashGroupRequestXml(companyName, fromTally, toTally)), parser: parseCustomCashGroupResponse },
            { key: 'debtors', promise: makeApiRequestWithRetry(createCustomDebtorsRequestXml(companyName, fromTally, toTally)), parser: parseCustomDebtorsResponse },
            { key: 'creditors', promise: makeApiRequestWithRetry(createCustomCreditorsRequestXml(companyName, fromTally, toTally)), parser: parseCustomCreditorsResponse },
            { key: 'stock', promise: makeApiRequestWithRetry(createCustomStockRequestXml(companyName, fromTally, toTally)), parser: parseCustomStockResponse },
            { key: 'groups', promise: makeApiRequestWithRetry(createCustomGroupRequestXml(companyName, fromTally, toTally)), parser: parseCustomGroupResponse },
            { key: 'allLedgers', promise: makeApiRequestWithRetry(createRequestXml('ledgers', 'Ledger', 'Name,Parent,ClosingBalance,Address,StateName', null, fromTally, toTally, companyName)), parser: parseLedgerCollection }
        ];

        let completedRequests = 0;
        const totalRequests = requests.length;
        const allResults = [];
        const BATCH_SIZE = 2; // REDUCED FROM 4 to lower server load

        for (let i = 0; i < requests.length; i += BATCH_SIZE) {
            const batch = requests.slice(i, i + BATCH_SIZE);
            const batchPromises = batch.map(req => 
                req.promise.finally(() => {
                    completedRequests++;
                    const percentage = Math.round((completedRequests / totalRequests) * 100);
                    progressBar.style.width = `${percentage}%`;
                    progressText.textContent = `Fetching Financial Data... ${percentage}%`;
                })
            );
            const batchResults = await Promise.allSettled(batchPromises);
            allResults.push(...batchResults);
        }

        const data = {};
        let hasError = false;
        allResults.forEach((result, index) => {
            const requestKey = requests[index].key;
            const parser = requests[index].parser;
            if (result.status === 'fulfilled') {
                data[requestKey] = parser(result.value);
            } else {
                console.error(`Request for ${requestKey} failed:`, result.reason);
                data[requestKey] = null;
                hasError = true;
            }
        });
        
        if(hasError) {
             errorMessage.textContent = `One or more data requests failed. Some data may be missing. Please try refreshing.`;
             errorMessage.style.display = 'block';
        }

        
        if (data.companyDetails) {
            const fullCompanyDetails = {
                ...data.companyDetails,
                companyName: TALLY_SETTINGS.companyName
            };
            localStorage.setItem('companyDetails', JSON.stringify(fullCompanyDetails));
        } else {
            localStorage.removeItem('companyDetails');
        }
        localStorage.setItem('tallySettings', JSON.stringify(TALLY_SETTINGS));
        


        const updateCard = (cardIndex, value, type = null) => {
            const card = document.getElementById(`card-${cardIndex}`);
            if (card && value !== null) {
                card.querySelector('.amount').innerHTML = formatCurrency(value, true);
                if (type) {
                    card.classList.add('clickable-card');
                    card.dataset.type = type;
                }
            }
        };

        MASTER_SALES_VOUCHERS = data.salesListForTable || [];
        MASTER_RECEIPT_VOUCHERS = data.receiptListForTable || [];
        MASTER_PURCHASE_VOUCHERS = data.purchaseList || [];
        MASTER_PAYMENT_VOUCHERS = data.paymentList || [];
        MASTER_BILLS_RECEIVABLE_LIST = data.billsReceivable?.list || [];
        MASTER_BILLS_PAYABLE_LIST = data.billsPayable?.list || [];
        CURRENTLY_DISPLAYED_BILLS = MASTER_BILLS_RECEIVABLE_LIST;


        const salesTotals = calculatePeriodicTotals(MASTER_SALES_VOUCHERS);
        const receiptTotals = calculatePeriodicTotals(MASTER_RECEIPT_VOUCHERS);
        const purchaseTotal = (MASTER_PURCHASE_VOUCHERS || []).reduce((sum, v) => sum + Math.abs(v.amount), 0);
        const paymentTotal = (MASTER_PAYMENT_VOUCHERS || []).reduce((sum, v) => sum + Math.abs(v.amount), 0);

        updateCard(0, data.billsReceivable?.total, 'Receivables');
        updateCard(1, data.billsPayable?.total, 'Payables');
        updateCard(2, data.bankTotal, 'Bank');
        updateCard(3, data.cashTotal, 'Cash');
        updateCard(4, data.salesCardTotal, 'Sales');
        updateCard(5, purchaseTotal, 'Purchase');
        updateCard(6, data.receiptCardTotal, 'Receipt');
        updateCard(7, paymentTotal, 'Payment');

        renderPeriodicTable('sales-periodic-table', salesTotals);
        renderPeriodicTable('receipt-periodic-table', receiptTotals);

        MASTER_DEBTORS_LIST = data.debtors?.list || [];
        populateList(debtorsUl, MASTER_DEBTORS_LIST.filter(l => l.parsedAmount !== 0), "No Sundry Debtors found.", ledgerFormatter);
        localStorage.setItem('masterDebtorsList', JSON.stringify(MASTER_DEBTORS_LIST)); // Save for sales order page

        MASTER_CREDITORS_LIST = data.creditors?.list || [];
        populateList(creditorsUl, MASTER_CREDITORS_LIST.filter(l => l.parsedAmount !== 0), "No Sundry Creditors found.", ledgerFormatter);

        MASTER_BANK_ACCOUNTS_LIST = data.bankAccounts?.list || [];
        populateList(bankUl, MASTER_BANK_ACCOUNTS_LIST, "No Bank Accounts found.", ledgerFormatter);

        MASTER_STOCK_ITEMS_LIST = data.stock || [];
        populateList(stockItemsUl, MASTER_STOCK_ITEMS_LIST, "No Stock Items found.", item => `<li><span>${item.NAME}</span><span>${item.CLOSINGBALANCE||'0'}</span><span class="amount cr">${formatCurrency(item.CLOSINGVALUE,true)}</span></li>`);
        localStorage.setItem('masterStockItemsList', JSON.stringify(MASTER_STOCK_ITEMS_LIST)); // Save for sales order page

        MASTER_AGGREGATED_GROUPS_LIST = data.groups || [];
        renderGroupBalanceList(MASTER_AGGREGATED_GROUPS_LIST);
        
        MASTER_LEDGER_LIST = data.allLedgers?.list || [];
        populateList(allLedgersUl, MASTER_LEDGER_LIST.filter(l => l.parsedAmount !== 0), "No Ledgers found.", ledgerFormatter);

        setTimeout(() => {
            progressOverlay.style.display = 'none';
        }, 400);
    };

    const fetchAndShowVouchersForLedger = async (ledgerName) => {
        voucherFilterControls.style.display = 'none';
        voucherTotalFooter.style.display = 'none';
        voucherDetailsTitle.textContent = `Vouchers for ${ledgerName}`;
        voucherListContainer.innerHTML = `<div class="state-indicator"><div class="spinner"></div><p>Fetching vouchers...</p></div>`;
        openModal(voucherDetailsModal);
        
        try {
            const xml = createCustomVoucherRequestXml(ledgerName, TALLY_SETTINGS.companyName, formatDateForTally(fromDateInput.value), formatDateForTally(toDateInput.value));
            const response = await makeApiRequestWithRetry(xml);
            const vouchers = parseCustomVoucherResponse(response);
            renderTabularVouchers(vouchers);
        } catch (error) { 
            voucherListContainer.innerHTML = `<div class="state-indicator error-display">${error.message}</div>`; 
        }
    };
    
    const showVouchersByType = (voucherType) => {
        voucherDetailsTitle.textContent = `${voucherType} Vouchers`;
        voucherFilterControls.style.display = 'flex'; 

        voucherFromDateInput.value = fromDateInput.value;
        voucherToDateInput.value = toDateInput.value;
        voucherSearchInput.value = '';
        
        switch(voucherType) {
            case 'Sales':
                CURRENT_VOUCHER_LIST = MASTER_SALES_VOUCHERS;
                break;
            case 'Receipt':
                CURRENT_VOUCHER_LIST = MASTER_RECEIPT_VOUCHERS;
                break;
            case 'Purchase':
                CURRENT_VOUCHER_LIST = MASTER_PURCHASE_VOUCHERS;
                break;
            case 'Payment':
                CURRENT_VOUCHER_LIST = MASTER_PAYMENT_VOUCHERS;
                break;
            default:
                CURRENT_VOUCHER_LIST = [];
        }
        
        applyVoucherFilter();
        openModal(voucherDetailsModal);
    };

    const showLedgerDetailsForCard = async (dataType) => {
        const fromTally = formatDateForTally(fromDateInput.value);
        const toTally = formatDateForTally(toDateInput.value);

        if (dataType === 'Cash') {
            ledgerDetailsTitle.textContent = 'Cash-in-Hand Details';
            openModal(ledgerDetailsModal);
            try {
                const cashData = await makeApiRequestWithRetry(createRequestXml('MBookCashLedger', 'Ledger', 'Name,ClosingBalance', '$$GroupCash', fromTally, toTally, TALLY_SETTINGS.companyName)).then(parseSimpleLedgerCollection);
                populateList(ledgerDetailsUl, cashData.list, "No cash ledgers found.", ledgerFormatter);
            } catch (error) {
                console.error("Failed to fetch cash ledger details:", error);
                ledgerDetailsUl.innerHTML = `<li>Error loading details.</li>`;
            }
            return;
        }
        
        if (dataType === 'Bank') {
            ledgerDetailsTitle.textContent = 'Bank Accounts Details';
            openModal(ledgerDetailsModal);
            populateList(ledgerDetailsUl, MASTER_BANK_ACCOUNTS_LIST, "No Bank Accounts found.", ledgerFormatter);
            return;
        }

        const detailsMap = { 
            Payables: { title: 'Sundry Creditors Details', list: MASTER_CREDITORS_LIST }
        };
        const detailInfo = detailsMap[dataType];
        if (!detailInfo) return;
        ledgerDetailsTitle.textContent = detailInfo.title;
        populateList(ledgerDetailsUl, detailInfo.list.filter(l => l.parsedAmount !== 0), "No ledgers found.", ledgerFormatter);
        openModal(ledgerDetailsModal);
    };

    const renderGroupedBills = (billsToRender) => {
        let grandTotalAmount = 0;
    
        if (!billsToRender || billsToRender.length === 0) {
            billsReceivableContainer.innerHTML = '<div class="no-items-msg" style="padding: 2rem; text-align: center;">No bills match your criteria.</div>';
            billsTotalAmount.textContent = formatCurrency(0, true);
            return;
        }
    
        const groupedByParty = billsToRender.reduce((acc, bill) => {
            const party = bill.partyName;
            if (!acc[party]) {
                acc[party] = { bills: [], totalAmount: 0, totalOverdue: 0 };
            }
            acc[party].bills.push(bill);
            acc[party].totalAmount += bill.amount;
            acc[party].totalOverdue += bill.overdueBalance;
            grandTotalAmount += bill.amount;
            return acc;
        }, {});
    
        let containerHtml = '';
    
        for (const partyName in groupedByParty) {
            const partyData = groupedByParty[partyName];
            
            const detailsHtml = partyData.bills.map(bill => `
                <div class="detail-row">
                    <span>${bill.partyName}</span>
                    <span>${bill.billDate}</span>
                    <span>${bill.billNo}</span>
                    <span>${bill.dueDate}</span>
                    <span>${formatCurrency(bill.overdueBalance, true)}</span>
                    <span>${formatCurrency(bill.amount, true)}</span>
                </div>
            `).join('');
    
            containerHtml += `
                <div class="party-group">
                    <div class="party-summary-row">
                        <span>
                            <svg class="caret-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            ${partyName}
                        </span>
                        <span>${formatCurrency(partyData.totalOverdue, true)}</span>
                        <span>${formatCurrency(partyData.totalAmount, true)}</span>
                    </div>
                    <div class="party-details-container">
                        <div class="details-header">
                            <span>Party Name</span>
                            <span>Bill Date</span>
                            <span>Reference</span>
                            <span>Due Date</span>
                            <span>Pending balance</span>
                            <span>Overdue Balance</span>
                            
                            
                        </div>
                        ${detailsHtml}
                    </div>
                </div>
            `;
        }
    
        billsReceivableContainer.innerHTML = containerHtml;
        billsTotalAmount.textContent = formatCurrency(grandTotalAmount, true);
    };

    const applyBillsFilter = () => {
        const searchTerm = billSearchInput.value.toLowerCase();
        
        let filteredBills = CURRENTLY_DISPLAYED_BILLS;
    
        if (searchTerm) {
            filteredBills = filteredBills.filter(bill =>
                bill.partyName.toLowerCase().includes(searchTerm) ||
                bill.billNo.toLowerCase().includes(searchTerm)
            );
        }
        
        renderGroupedBills(filteredBills);
    };
    
    const fetchAndShowBillsReceivable = async () => {
        billsReceivableContainer.innerHTML = `<div class="state-indicator" style="padding: 2rem;"><div class="spinner"></div><p>Fetching bills...</p></div>`;
        billsTotalAmount.textContent = '--';
    
        const fromTally = formatDateForTally(billFromDateInput.value);
        const toTally = formatDateForTally(billToDateInput.value);
    
        try {
            const xml = createCustomReceivablesRequestXml(TALLY_SETTINGS.companyName, fromTally, toTally);
            const response = await makeApiRequestWithRetry(xml);
            const billsData = parseCustomReceivablesResponse(response);
            
            CURRENTLY_DISPLAYED_BILLS = billsData.list || [];
    
            applyBillsFilter();
    
        } catch (error) {
            billsReceivableContainer.innerHTML = `<div class="no-items-msg error-display" style="display:block; margin: 1rem;">${error.message}</div>`;
        }
    };

    const showBillsReceivableDetails = () => {
        const titleElement = document.getElementById('bills-receivable-title');
        if (titleElement) titleElement.textContent = 'Bills Receivable';

        billSearchInput.value = '';
        billFromDateInput.value = fromDateInput.value;
        billToDateInput.value = toDateInput.value;
        CURRENTLY_DISPLAYED_BILLS = MASTER_BILLS_RECEIVABLE_LIST;
        renderGroupedBills(CURRENTLY_DISPLAYED_BILLS);
        openModal(billsReceivableModal);
    };
    
    const showBillsPayableDetails = () => {
        const titleElement = document.getElementById('bills-receivable-title');
        if (titleElement) titleElement.textContent = 'Bills Payable';

        billSearchInput.value = '';
        billFromDateInput.value = fromDateInput.value;
        billToDateInput.value = toDateInput.value;
        CURRENTLY_DISPLAYED_BILLS = MASTER_BILLS_PAYABLE_LIST;
        renderGroupedBills(CURRENTLY_DISPLAYED_BILLS);
        openModal(billsReceivableModal);
    };

    const applyVoucherFilter = () => {
        const fromDateStr = voucherFromDateInput.value;
        const toDateStr = voucherToDateInput.value;
        const fromDate = fromDateStr ? new Date(fromDateStr) : null;
        const toDate = toDateStr ? new Date(toDateStr) : null;
        
        const searchTerm = voucherSearchInput.value.toLowerCase();
        
        if(fromDate) fromDate.setHours(0, 0, 0, 0);
        if(toDate) toDate.setHours(23, 59, 59, 999);
        
        let filteredVouchers = CURRENT_VOUCHER_LIST;

        if (fromDate || toDate) {
            filteredVouchers = filteredVouchers.filter(v => {
                if (!v.date) return false;
                const voucherDate = v.date;
                const isAfterFrom = fromDate ? voucherDate >= fromDate : true;
                const isBeforeTo = toDate ? voucherDate <= toDate : true;
                return isAfterFrom && isBeforeTo;
            });
        }

        if (searchTerm) {
            filteredVouchers = filteredVouchers.filter(v => 
                v.partyLedgerName.toLowerCase().includes(searchTerm) ||
                v.voucherTypeName.toLowerCase().includes(searchTerm) ||
                v.voucherNumber.toLowerCase().includes(searchTerm)
            );
        }

        renderSimpleVoucherList(filteredVouchers);
    };

    const fetchAndPopulateCompanies = async () => {
        showState('loading');
        try {
            const response = await makeApiRequestWithRetry(createCompanyListRequestXml());
            const companies = parseCompanyListResponse(response);
            
            if (companies.length > 0) {
                companySelector.innerHTML = companies.map(c => `<option value="${c}">${c}</option>`).join('');
                TALLY_SETTINGS.companyName = companies[0];
                await fetchAndDisplayTallyData();
            } else {
                errorMessage.textContent = 'No companies found in Tally. Please ensure Tally is running and a company is open.';
                showState('error');
            }
        } catch (error) {
            errorMessage.textContent = `Error fetching company list: ${error.message}`;
            showState('error');
        }
    };

    const setupSearchFunctionality = () => {
        document.querySelectorAll('.search-toggle-btn').forEach(button => {
            button.addEventListener('click', () => {
                const filterContainer = button.closest('.dashboard-section').querySelector('.filter-container');
                filterContainer.classList.toggle('visible');
            });
        });

        document.querySelectorAll('.filter-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const filterValue = e.target.value.toLowerCase();
                const inputId = e.target.id;

                if (['voucher-search-input', 'bill-search-input'].includes(inputId)) return;


                switch (inputId) {
                    case 'debtors-filter-input':
                        populateList(debtorsUl, MASTER_DEBTORS_LIST.filter(l => l.NAME.toLowerCase().includes(filterValue)), "No debtors match search.", ledgerFormatter);
                        break;
                    case 'creditors-filter-input':
                        populateList(creditorsUl, MASTER_CREDITORS_LIST.filter(l => l.NAME.toLowerCase().includes(filterValue)), "No creditors match search.", ledgerFormatter);
                        break;
                    case 'bank-filter-input':
                        populateList(bankUl, MASTER_BANK_ACCOUNTS_LIST.filter(l => l.NAME.toLowerCase().includes(filterValue)), "No banks match search.", ledgerFormatter);
                        break;
                    case 'stock-filter-input':
                         populateList(stockItemsUl, MASTER_STOCK_ITEMS_LIST.filter(item => item.NAME.toLowerCase().includes(filterValue)), "No stock items match search.", item => `<li><span>${item.NAME}</span><span>${item.CLOSINGBALANCE||'0'}</span><span class="amount cr">${formatCurrency(item.CLOSINGVALUE,true)}</span></li>`);
                        break;
                    case 'group-filter-input':
                        renderGroupBalanceList(MASTER_AGGREGATED_GROUPS_LIST.filter(g => g.NAME.toLowerCase().includes(filterValue)));
                        break;
                    case 'ledger-filter-input':
                        populateList(allLedgersUl, MASTER_LEDGER_LIST.filter(l => l.NAME.toLowerCase().includes(filterValue)), "No ledgers match search.", ledgerFormatter);
                        break;
                }
            });
        });
    };

    const initializeDashboard = () => {
        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();
        const fromYear = month >= 3 ? year : year - 1;
        fromDateInput.value = `${fromYear}-04-01`;
        toDateInput.value = today.toISOString().split('T')[0];
        fetchAndPopulateCompanies();
    };

    const handlePeriodicRowClick = (event, voucherType) => {
        const row = event.target.closest('tr');
        if (!row || !row.querySelector('td[data-period]')) return; 

        const period = row.querySelector('td[data-period]').dataset.period;
        
        const now = new Date();
        let fromDate = new Date();
        let toDate = new Date(); 

        now.setHours(0, 0, 0, 0);
        toDate.setHours(23, 59, 59, 999);

        switch (period) {
            case 'today':
                fromDate = new Date(now);
                break;
            case 'yesterday':
                fromDate = new Date(now);
                fromDate.setDate(fromDate.getDate() - 1);
                toDate = new Date(now);
                toDate.setDate(toDate.getDate() - 1);
                toDate.setHours(23, 59, 59, 999);
                break;
            case 'week':
                fromDate = new Date(now);
                fromDate.setDate(fromDate.getDate() - now.getDay());
                break;
            case 'month':
                fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'quarter':
                const quarter = Math.floor(now.getMonth() / 3);
                fromDate = new Date(now.getFullYear(), quarter * 3, 1);
                break;
            case 'year':
                fromDate = new Date(now.getFullYear(), 0, 1);
                break;
            default:
                return;
        }
        
        showVouchersByType(voucherType);

        voucherFromDateInput.value = fromDate.toISOString().split('T')[0];
        voucherToDateInput.value = toDate.toISOString().split('T')[0];
        applyVoucherFilter();
    };

    // --- EVENT LISTENERS ---
    const setupModalCloseHandlers = (modal) => {
        const closeBtn = modal.querySelector('.close-btn');
        modal.addEventListener('click', e => { if (e.target === modal) closeModal(modal); });
        if (closeBtn) closeBtn.addEventListener('click', () => closeModal(modal));
    };
    [settingsModal, ledgerDetailsModal, voucherDetailsModal, registerModal, createPartyModal, billsReceivableModal].forEach(setupModalCloseHandlers);
    
    companySelector.addEventListener('change', () => {
        TALLY_SETTINGS.companyName = companySelector.value;
        fetchAndDisplayTallyData();
    });

    createPartyForm.addEventListener('submit', handleCreatePartySubmit);
    settingsBtn.addEventListener('click', () => openModal(settingsModal));
    refreshBtn.addEventListener('click', fetchAndDisplayTallyData);
    applyDateBtn.addEventListener('click', fetchAndDisplayTallyData);

    groupBalanceUl.addEventListener('click', (e) => {
        const groupName = e.target.closest('li')?.dataset.groupname;
        if (groupName) {
            ledgerDetailsTitle.textContent = `Ledgers in ${groupName}`;
            populateList(ledgerDetailsUl, MASTER_LEDGER_LIST.filter(l => l.PARENT === groupName), "No ledgers in group.", ledgerFormatter);
            openModal(ledgerDetailsModal);
        }
    });

    summaryCardsContainer.addEventListener('click', (e) => {
        const card = e.target.closest('.clickable-card');
        const dataType = card?.dataset.type;
        if (dataType === 'Receivables') {
            showBillsReceivableDetails();
        } else if (dataType === 'Payables') {
            showBillsPayableDetails();
        } else if (['Sales', 'Purchase', 'Receipt', 'Payment'].includes(dataType)) {
            showVouchersByType(dataType);
        } else if (dataType) {
            showLedgerDetailsForCard(dataType);
        }
    });
    
    // Voucher Filter Listeners
    voucherSearchInput.addEventListener('input', applyVoucherFilter);
    voucherApplyFilterBtn.addEventListener('click', applyVoucherFilter);

    // Bill Filter Listeners
    billSearchInput.addEventListener('input', applyBillsFilter);
    billFilterBtn.addEventListener('click', fetchAndShowBillsReceivable);

    salesPeriodicTable.addEventListener('click', (e) => handlePeriodicRowClick(e, 'Sales'));
    receiptPeriodicTable.addEventListener('click', (e) => handlePeriodicRowClick(e, 'Receipt'));


    const handleLedgerClick = (e) => {
        const ledgerName = e.target.closest('.clickable-ledger')?.dataset.ledgername;
        if (ledgerName) fetchAndShowVouchersForLedger(ledgerName);
    };
    [allLedgersUl, debtorsUl, creditorsUl, bankUl, ledgerDetailsUl].forEach(ul => ul.addEventListener('click', handleLedgerClick));

    billsReceivableContainer.addEventListener('click', (e) => {
        const summaryRow = e.target.closest('.party-summary-row');
        if (summaryRow) {
            const detailsContainer = summaryRow.nextElementSibling;
            summaryRow.classList.toggle('expanded');
            detailsContainer.classList.toggle('expanded');
        }
    });

    // --- Main application entry point ---
    const main = async () => {
        loginForm.addEventListener('submit', handleLogin);
        logoutBtn.addEventListener('click', () => { if (confirm("Are you sure?")) handleLogout(); });
        
        setupSearchFunctionality();

        if (!supabaseClient) { loginPage.style.display = 'flex'; appContainer.style.display = 'none'; return; };
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) await checkUserStatusAndLaunch(session.user);
        else { loginPage.style.display = 'flex'; appContainer.style.display = 'none'; }
    };

    main();
})