document.addEventListener('DOMContentLoaded', () => {
    // --- FORM ELEMENT SELECTORS ---
    const salesOrderForm = document.getElementById('sales-order-form');
    const partyNameInput = document.getElementById('party-name');
    const partyAddressInput = document.getElementById('party-address');
    const partyStateInput = document.getElementById('party-state');
    const itemEntryContainer = document.getElementById('item-entry-container');
    const addItemRowBtn = document.getElementById('add-item-row-btn');
    const grandTotalEl = document.getElementById('so-grand-total');
    const feedbackMessageEl = document.getElementById('so-feedback-message');
    const saveBtn = document.getElementById('save-so-btn');

    // --- DATALIST SELECTORS ---
    const partyListDatalist = document.getElementById('party-list');
    const stockItemListDatalist = document.getElementById('stock-item-list');

    // --- GLOBAL STATE ---
    let MASTER_DEBTORS_LIST = [];
    let MASTER_STOCK_ITEMS_LIST = [];
    let companyDetails = {};

    // *** Add Supabase client and API functionality for this page ***
    const SUPABASE_URL = 'https://fiuveeclquvgauzgrjuk.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpdXZlZWNscXV2Z2F1emdyanVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc1ODQxMTQsImV4cCI6MjA3MzE2MDExNH0.ZySEBcUQl71E3-6e6vBYvon3Alx6f0HREsyOc1akv3U';
    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const BACKEND_URL = '/api/tally-request';

    // --- HELPER FUNCTIONS ---
    const formatCurrency = (number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(number);
    const showFeedbackMessage = (message, isSuccess = false) => {
        feedbackMessageEl.textContent = message;
        feedbackMessageEl.className = 'feedback-display visible';
        feedbackMessageEl.classList.add(isSuccess ? 'success' : 'error');
        feedbackMessageEl.scrollIntoView({ behavior: 'smooth' });
    };
    const hideFeedbackMessage = () => feedbackMessageEl.classList.remove('visible');

    async function makeApiRequest(xmlBody) {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error || !session) {
            throw new Error("Authentication error: Could not get user session.");
        }
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ xmlBody }),
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response.' }));
            throw new Error(errorData.error || `Request failed with status ${response.status}`);
        }
        return response.json();
    }
    
    // *** UPDATED: XML builder now also fetches the State Name ***
    const createPartyDetailsRequestXml = (partyName) => {
        const escapedPartyName = partyName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
        return `<ENVELOPE>
            <HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Object</TYPE><SUBTYPE>Ledger</SUBTYPE><ID TYPE="Name">${escapedPartyName}</ID></HEADER>
            <BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT><SVCURRENTCOMPANY>${companyDetails.companyName}</SVCURRENTCOMPANY></STATICVARIABLES><FETCHLIST>
                <FETCH>Address.*</FETCH>
                <FETCH>LedStateName</FETCH>
            </FETCHLIST></DESC></BODY>
        </ENVELOPE>`;
    };
    
    // *** UPDATED: Parser now extracts both Address and State ***
    const parsePartyDetailsResponse = (response) => {
        const envelope = response?.ENVELOPE;
        if (!envelope) {
             console.error('[DEBUG] ENVELOPE not found in party details response.');
             return { address: '', state: '' };
        }

        const ledger = envelope?.BODY?.DATA?.TALLYMESSAGE?.LEDGER;
        if (!ledger) {
            console.error('[DEBUG] LEDGER object not found at the expected path in party details response.');
            return { address: '', state: '' };
        }

        let parsedAddress = '';
        const addressListObject = ledger['ADDRESS.LIST'];
        if (addressListObject && addressListObject.ADDRESS) {
            const addresses = Array.isArray(addressListObject.ADDRESS) ? addressListObject.ADDRESS : [addressListObject.ADDRESS];
            parsedAddress = addresses.map(addr => (addr || '').trim()).join('\n');
        }

        let parsedState = '';
        const stateNode = ledger.LEDSTATENAME;
        if (stateNode) {
            parsedState = (stateNode.value || stateNode || '').trim();
        }

        return { address: parsedAddress, state: parsedState };
    };

    // --- CORE LOGIC ---
    const calculateTotals = () => {
        let grandTotal = 0;
        const itemRows = itemEntryContainer.querySelectorAll('.so-item-row');
        itemRows.forEach(row => {
            const qtyInput = row.querySelector('.item-qty');
            const rateInput = row.querySelector('.item-rate');
            const amountEl = row.querySelector('.item-amount-display');

            const qty = parseFloat(qtyInput.value) || 0;
            const rate = parseFloat(rateInput.value) || 0;
            const amount = qty * rate;

            amountEl.textContent = formatCurrency(amount);
            grandTotal += amount;
        });

        const discount = parseFloat(document.getElementById('gross-discount').value) || 0;
        grandTotal -= discount;

        grandTotalEl.textContent = formatCurrency(grandTotal > 0 ? grandTotal : 0);
    };

    const createItemRow = () => {
        const rowId = `item-${Date.now()}`;
        const row = document.createElement('div');
        row.className = 'so-item-row';
        row.id = rowId;
        row.innerHTML = `
            <div class="form-group">
                <input type="text" list="stock-item-list" class="item-name" placeholder="Select or type item" required>
            </div>
            <div class="form-group">
                <input type="number" class="item-qty" placeholder="0" required step="any" min="0.01">
            </div>
            <div class="form-group">
                <input type="number" class="item-rate" placeholder="0.00" required step="any" min="0">
            </div>
            <div class="form-group">
                <input type="number" class="item-gst" placeholder="18" value="18" required step="any" min="0">
            </div>
            <div class="item-amount-display">₹ 0.00</div>
            <button type="button" class="remove-item-btn" title="Remove Item">&times;</button>
        `;
        itemEntryContainer.appendChild(row);
        row.querySelector('.item-name').focus();
    };
    
    const handleItemSelected = (event) => {
        const input = event.target;
        if (!input.classList.contains('item-name')) return;

        const selectedItemName = input.value;
        const itemDetails = MASTER_STOCK_ITEMS_LIST.find(p => p.NAME === selectedItemName);

        if (itemDetails && itemDetails.standardRate > 0) {
            const itemRow = input.closest('.so-item-row');
            const rateInput = itemRow.querySelector('.item-rate');
            if (rateInput) {
                rateInput.value = itemDetails.standardRate.toFixed(2);
                rateInput.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }
    };
    
    // *** UPDATED: Event handler now populates both Address and State fields ***
    const handlePartySelect = async (event) => {
        const selectedPartyName = event.target.value;
        const partyDetails = MASTER_DEBTORS_LIST.find(p => p.NAME === selectedPartyName);
        
        if (partyDetails) {
            partyAddressInput.value = 'Fetching details...';
            partyStateInput.value = 'Fetching...';
            
            try {
                const xml = createPartyDetailsRequestXml(selectedPartyName);
                const response = await makeApiRequest(xml);
                console.log('--- [DEBUG] Raw Party Details Response from Tally ---', JSON.stringify(response, null, 2));

                const { address: fetchedAddress, state: fetchedState } = parsePartyDetailsResponse(response);
                console.log(`--- [DEBUG] Parsed Details: Address="${fetchedAddress}", State="${fetchedState}"`);

                partyAddressInput.value = fetchedAddress || partyDetails.ADDRESS || '';
                partyStateInput.value = fetchedState || partyDetails.STATENAME || ''; // Use fetched state, fallback to master list
            } catch (error) {
                console.error("Failed to fetch party details:", error);
                partyAddressInput.value = partyDetails.ADDRESS || 'Could not fetch address.';
                partyStateInput.value = partyDetails.STATENAME || 'Could not fetch state.';
            }
        } else {
            partyAddressInput.value = '';
            partyStateInput.value = '';
        }
    };
    
    const handleSubmit = async (event) => {
        event.preventDefault();
        hideFeedbackMessage();
        
        if (!companyDetails.companyName) {
            showFeedbackMessage("Could not find company details. Please go to the dashboard and click 'Refresh' first.", false);
            return;
        }

        saveBtn.disabled = true;
        saveBtn.innerHTML = 'Saving...';
        
        const items = [];
        const itemRows = itemEntryContainer.querySelectorAll('.so-item-row');
        let formIsValid = true;
        
        itemRows.forEach(row => {
            const name = row.querySelector('.item-name').value;
            const qty = row.querySelector('.item-qty').value;
            const rate = row.querySelector('.item-rate').value;
            const gstRate = row.querySelector('.item-gst').value;

            if (!name || !qty || !rate) formIsValid = false;
            
            items.push({
                stockItemName: name,
                quantity: qty,
                rate: rate,
                gstRate: parseFloat(gstRate) || 0,
                descriptions: []
            });
        });

        if (items.length === 0) {
            formIsValid = false;
            showFeedbackMessage("You must add at least one inventory item.", false);
        }

        const orderData = {
            voucherDate: document.getElementById('so-date').value,
            orderReference: document.getElementById('so-reference').value,
            partyName: partyNameInput.value,
            buyerNameOverride: document.getElementById('buyer-name-override').value,
            billToAddress: partyAddressInput.value,
            narration: document.getElementById('so-narration').value,
            discount: document.getElementById('gross-discount').value || '0',
            items: items,
            companyDetails: {
                ...companyDetails
            },
            partyDetails: {
                state: partyStateInput.value,
                gstRegType: 'Regular'
            }
        };

        if (!orderData.voucherDate || !orderData.orderReference || !orderData.partyName || !formIsValid) {
             showFeedbackMessage("Please fill all required fields (*) correctly.", false);
             saveBtn.disabled = false;
             saveBtn.innerHTML = 'Save to Tally';
             return;
        }

        try {
            const result = await TallyImporter.importSalesOrder(orderData);
            if (result.success) {
                showFeedbackMessage(`Sales Order created successfully!`, true);
                salesOrderForm.reset();
                document.getElementById('so-date').valueAsDate = new Date();
                calculateTotals();
                saveBtn.disabled = false;
                saveBtn.innerHTML = 'Save to Tally';
            } else {
                showFeedbackMessage(`Error: ${result.message}`, false);
                saveBtn.disabled = false;
                saveBtn.innerHTML = 'Save to Tally';
            }
        } catch(e) {
             showFeedbackMessage(`A critical error occurred: ${e.message}`, false);
             saveBtn.disabled = false;
             saveBtn.innerHTML = 'Save to Tally';
        }
    };

    // --- INITIALIZATION ---
    const initializeForm = () => {
        try {
            const debtorsData = localStorage.getItem('masterDebtorsList');
            const stockData = localStorage.getItem('masterStockItemsList');
            const companyData = localStorage.getItem('companyDetails');

            if (debtorsData) {
                MASTER_DEBTORS_LIST = JSON.parse(debtorsData);
                partyListDatalist.innerHTML = MASTER_DEBTORS_LIST.map(d => `<option value="${d.NAME}"></option>`).join('');
            }
            if (stockData) {
                MASTER_STOCK_ITEMS_LIST = JSON.parse(stockData);
                stockItemListDatalist.innerHTML = MASTER_STOCK_ITEMS_LIST.map(i => `<option value="${i.NAME}"></option>`).join('');
            }
            if (companyData) {
                 companyDetails = JSON.parse(companyData);
            } else {
                 showFeedbackMessage("Company data not found. Please visit the dashboard and click 'Refresh' to load company details before creating an order.", false);
            }

            console.log('--- [DEBUG] Initial Data Loaded on Sales Order Page ---');
            console.log('Master Debtors List:', MASTER_DEBTORS_LIST);
            console.log('Master Stock Items List:', MASTER_STOCK_ITEMS_LIST);

        } catch (e) {
            console.error("Failed to load master data from localStorage", e);
            showFeedbackMessage("Could not load required data. Please go back to the dashboard and refresh.", false);
        }
        
        document.getElementById('so-date').valueAsDate = new Date();
        createItemRow();
        
        addItemRowBtn.addEventListener('click', createItemRow);
        itemEntryContainer.addEventListener('click', e => {
            if (e.target.classList.contains('remove-item-btn')) {
                e.target.closest('.so-item-row').remove();
                calculateTotals();
            }
        });
        salesOrderForm.addEventListener('input', calculateTotals);
        salesOrderForm.addEventListener('submit', handleSubmit);
        partyNameInput.addEventListener('input', handlePartySelect);
        itemEntryContainer.addEventListener('input', handleItemSelected);
    };

    initializeForm();
});