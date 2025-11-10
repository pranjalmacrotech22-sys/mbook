/**
 * ===================================================================================
 * M-Book Tally Importer Module (Corrected and Updated for Sales Orders)
 * 
 * This file handles the logic for PUSHING data TO Tally via XML.
 * 
 * CHANGES:
 * 1. REMOVED the Sales Voucher functionality to avoid confusion.
 * 2. This module now correctly handles importing Ledgers and Sales Orders.
 * 3. Updated `_parseImportResponse` to handle multiple Tally success formats.
 * 4. REFACTORED _sendRequest to use Supabase JWT for authentication.
 * 5. UPDATED _parseImportResponse to correctly handle wrapped JSON responses from the backend.
 * ===================================================================================
 */

// --- Initialize Supabase Client for authentication ---
const SUPABASE_URL = 'https://fiuveeclquvgauzgrjuk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpdXZlZWNscXV2Z2F1emdyanVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc1ODQxMTQsImV4cCI6MjA3MzE2MDExNH0.ZySEBcUQl71E3-6e6vBYvon3Alx6f0HREsyOc1akv3U';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);


const TallyImporter = {

    /**
     * Retrieves the Tally connection settings from localStorage.
     * @returns {object|null} The Tally settings object { companyName } or null if not found.
     */
    _getTallySettings: function() {
        const savedSettings = localStorage.getItem('tallySettings');
        if (!savedSettings) {
            console.error("Tally Importer: Connection settings not found. Please configure in the main dashboard first.");
            return null;
        }
        return JSON.parse(savedSettings);
    },

    /**
     * A private helper function to send the XML request to the backend proxy using JWT authentication.
     * @param {string} xmlBody - The complete Tally XML request for importing data.
     * @returns {Promise<object>} A promise that resolves with the parsed JSON response from the server.
     */
    _sendRequest: async function(xmlBody) {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error || !session) {
            throw new Error("Authentication error: Could not get user session. Please log in again.");
        }

        const BACKEND_URL = '/api/tally-request';

        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ xmlBody }),
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response from server.' }));
            throw new Error(errorData.error || `Request failed with status ${response.status}`);
        }
        
        return response.json();
    },

    /**
     * CORRECTED: Parses multiple response formats from Tally after an import operation.
     * @param {object} responseJson - The parsed JSON response from the backend.
     * @returns {object} An object indicating status, e.g., { success: true, message: "Voucher created successfully." }.
     */
    _parseImportResponse: function(responseJson) {
        // *** FIX STARTS HERE ***
        // Check if the actual Tally response is nested inside a 'data' property.
        // This handles cases where the backend wraps the raw Tally response.
        let tallyResponseData = responseJson;
        if (responseJson && responseJson.data && (responseJson.data.ENVELOPE || responseJson.data.RESPONSE)) {
            tallyResponseData = responseJson.data;
        }
        // *** FIX ENDS HERE ***

        // Now, use the potentially-nested data for parsing
        const responseEnvelope = tallyResponseData?.ENVELOPE;
        const directResponse = tallyResponseData?.RESPONSE;

        const lineError = responseEnvelope?.LINEERROR || responseEnvelope?.BODY?.DATA?.LINEERROR;
        if (lineError) {
             return { success: false, message: lineError };
        }

        const created = parseInt(responseEnvelope?.CREATED || responseEnvelope?.BODY?.DATA?.RESULT?.CREATED || directResponse?.CREATED || '0', 10);
        const altered = parseInt(responseEnvelope?.ALTERED || responseEnvelope?.BODY?.DATA?.RESULT?.ALTERED || directResponse?.ALTERED || '0', 10);

        if (created > 0 || altered > 0) {
            let message = '';
            if (created > 0) message += `Created: ${created}. `;
            if (altered > 0) message += `Altered: ${altered}.`;
            return { success: true, message: message.trim() };
        }

        const errors = parseInt(responseEnvelope?.ERRORS || responseEnvelope?.BODY?.DATA?.RESULT?.ERRORS || '0', 10);
        if (errors > 0) {
            return { success: false, message: `Tally reported ${errors} error(s). Possibly the name already exists.` };
        }
        
        console.error("Tally Import Error: The server response was not in the expected Tally XML format. Full server response below:");
        console.log(responseJson);
        return { success: false, message: "Invalid response structure from Tally. Check developer console for details.", data: responseJson };
    },

    /**
     * =======================================================================
     * PRIVATE XML CREATORS
     * =======================================================================
     */

    _createLedgerXML: function(ledgerData, companyName) {
        return `
        <ENVELOPE>
            <HEADER>
                <TALLYREQUEST>Import Data</TALLYREQUEST>
            </HEADER>
            <BODY>
                <IMPORTDATA>
                    <REQUESTDESC>
                        <REPORTNAME>All Masters</REPORTNAME>
                        <STATICVARIABLES>
                            <SVCURRENTCOMPANY>${companyName}</SVCURRENTCOMPANY>
                        </STATICVARIABLES>
                    </REQUESTDESC>
                    <REQUESTDATA>
                        <TALLYMESSAGE xmlns:UDF="TallyUDF">
                            <LEDGER NAME="${ledgerData.name}" ACTION="Create">
                                <NAME.LIST>
                                    <NAME>${ledgerData.name}</NAME>
                                </NAME.LIST>
                                <PARENT>${ledgerData.parent}</PARENT>
                                <ISBILLWISEON>Yes</ISBILLWISEON>
                            </LEDGER>
                        </TALLYMESSAGE>
                    </REQUESTDATA>
                </IMPORTDATA>
            </BODY>
        </ENVELOPE>
        `;
    },

    _createSalesOrderXML: function(orderData, companyName) {
        const _escapeXml = (text) => {
            if (typeof text !== 'string') return '';
            return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
        };

        const voucherDate = new Date(orderData.voucherDate);
        const tallyDateFormat = `${voucherDate.getFullYear()}${String(voucherDate.getMonth() + 1).padStart(2, '0')}${String(voucherDate.getDate()).padStart(2, '0')}`;
        const displayDueDate = `${voucherDate.getDate()}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][voucherDate.getMonth()]}-${String(voucherDate.getFullYear()).slice(-2)}`;
        
        const formatAddressList = (address, tagName) => {
            return address.split('\n').filter(line => line.trim()).map(line => `<${tagName}>${_escapeXml(line.trim())}</${tagName}>`).join('\n');
        };

        const billToAddressXml = formatAddressList(orderData.billToAddress, 'ADDRESS');
        const shipToAddressXml = formatAddressList(orderData.billToAddress, 'BASICBUYERADDRESS');

        let grossTotalWithoutTax = 0;
        const processedItems = orderData.items.map(item => {
            const quantity = parseFloat(item.quantity) || 0;
            const inclusiveRate = parseFloat(item.rate) || 0;
            const gstRateDecimal = (item.gstRate || 0) / 100.0;
            const baseRate = inclusiveRate > 0 ? inclusiveRate / (1 + gstRateDecimal) : 0;
            const itemBaseAmount = baseRate * quantity;
            grossTotalWithoutTax += itemBaseAmount;
            
            return {
              ...item,
              quantity: quantity,
              baseRate: baseRate,
              itemBaseAmount: itemBaseAmount,
            };
        });

        const grossDiscountInput = parseFloat(orderData.discount) || 0;
        let totalTaxAmount = 0;
        let taxableDiscount = 0;

        const grossTotalTax = processedItems.reduce((sum, item) => sum + (item.itemBaseAmount * (item.gstRate / 100)), 0);
        const grossTotalWithTax = grossTotalWithoutTax + grossTotalTax;

        if (grossTotalWithTax > 0 && grossDiscountInput > 0) {
            taxableDiscount = (grossDiscountInput * grossTotalWithoutTax) / grossTotalWithTax;
        }
        
        totalTaxAmount = processedItems.reduce((sum, item) => {
             let itemDiscount = 0;
            if (grossTotalWithoutTax > 0) {
                itemDiscount = (item.itemBaseAmount / grossTotalWithoutTax) * taxableDiscount;
            }
            const itemTaxableAmount = item.itemBaseAmount - itemDiscount;
            return sum + (itemTaxableAmount * (item.gstRate / 100));
        }, 0);


        const totalNetValue = grossTotalWithoutTax - taxableDiscount + totalTaxAmount;
        const companyState = orderData.companyDetails.state || '';
        const consigneeState = orderData.partyDetails.state || '';
        const isIntraState = companyState.trim().toLowerCase() === consigneeState.trim().toLowerCase() && consigneeState.trim() !== '';

        let taxAndDiscountLedgerEntriesXml = '';
        if (taxableDiscount > 0) {
            taxAndDiscountLedgerEntriesXml += `<LEDGERENTRIES.LIST><LEDGERNAME>Discount</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>-${taxableDiscount.toFixed(2)}</AMOUNT></LEDGERENTRIES.LIST>`;
        }

        if (isIntraState) {
            taxAndDiscountLedgerEntriesXml += `<LEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${(totalTaxAmount / 2).toFixed(2)}</AMOUNT></LEDGERENTRIES.LIST>`;
            taxAndDiscountLedgerEntriesXml += `<LEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${(totalTaxAmount / 2).toFixed(2)}</AMOUNT></LEDGERENTRIES.LIST>`;
        } else {
            taxAndDiscountLedgerEntriesXml += `<LEDGERENTRIES.LIST><LEDGERNAME>IGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${totalTaxAmount.toFixed(2)}</AMOUNT></LEDGERENTRIES.LIST>`;
        }

        const sanitizedPartyName = _escapeXml(orderData.partyName);
        const sanitizedBuyerName = _escapeXml(orderData.buyerNameOverride.trim() || orderData.partyName);
        const billToStateSanitized = _escapeXml(orderData.partyDetails.state);
        const effectiveGstRegType = orderData.partyDetails.gstRegType || 'Regular';

        const inventoryEntriesXml = processedItems.map(item => {
            const descriptionXml = item.descriptions.length > 0 ? `
                <BASICUSERDESCRIPTION.LIST TYPE="String">
                    ${item.descriptions.map(d => `<BASICUSERDESCRIPTION>${_escapeXml(d)}</BASICUSERDESCRIPTION>`).join('\n')}
                </BASICUSERDESCRIPTION.LIST>` : '';

            return `
            <ALLINVENTORYENTRIES.LIST>
             ${descriptionXml}
             <STOCKITEMNAME>${_escapeXml(item.stockItemName)}</STOCKITEMNAME>
             <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
             <RATE>${item.baseRate.toFixed(2)}</RATE>
             <AMOUNT>${item.itemBaseAmount.toFixed(2)}</AMOUNT>
             <ACTUALQTY>${item.quantity}</ACTUALQTY>
             <BILLEDQTY>${item.quantity}</BILLEDQTY>
             <BATCHALLOCATIONS.LIST>
              <BATCHNAME>Primary Batch</BATCHNAME>
              <ORDERNO>${_escapeXml(orderData.orderReference)}</ORDERNO>
              <AMOUNT>${item.itemBaseAmount.toFixed(2)}</AMOUNT>
              <ACTUALQTY>${item.quantity}</ACTUALQTY>
              <BILLEDQTY>${item.quantity}</BILLEDQTY>
              <ORDERDUEDATE>${displayDueDate}</ORDERDUEDATE>
             </BATCHALLOCATIONS.LIST>
             <ACCOUNTINGALLOCATIONS.LIST>
              <LEDGERNAME>Sales</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${item.itemBaseAmount.toFixed(2)}</AMOUNT>
             </ACCOUNTINGALLOCATIONS.LIST>
            </ALLINVENTORYENTRIES.LIST>
            `;
        }).join('');

        return `
        <ENVELOPE>
            <HEADER>
                <TALLYREQUEST>Import Data</TALLYREQUEST>
            </HEADER>
            <BODY>
                <IMPORTDATA>
                    <REQUESTDESC>
                        <REPORTNAME>Vouchers</REPORTNAME>
                        <STATICVARIABLES>
                          <SVCURRENTCOMPANY>${_escapeXml(companyName)}</SVCURRENTCOMPANY>
                        </STATICVARIABLES>
                    </REQUESTDESC>
                    <REQUESTDATA>
                        <TALLYMESSAGE xmlns:UDF="TallyUDF">
                            <VOUCHER VCHTYPE="Sales Order" ACTION="Create" OBJVIEW="Invoice Voucher View">
                                <ADDRESS.LIST TYPE="String">${billToAddressXml}</ADDRESS.LIST>
                                <BASICBUYERADDRESS.LIST TYPE="String">${shipToAddressXml}</BASICBUYERADDRESS.LIST>
                                <DATE>${tallyDateFormat}</DATE>
                                <EFFECTIVEDATE>${tallyDateFormat}</EFFECTIVEDATE>
                                <GSTREGISTRATIONTYPE>${effectiveGstRegType}</GSTREGISTRATIONTYPE>
                                <STATENAME>${billToStateSanitized}</STATENAME>
                                <CONSIGNEESTATENAME>${billToStateSanitized}</CONSIGNEESTATENAME>
                                <VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>
                                <PARTYNAME>${sanitizedPartyName}</PARTYNAME>
                                <PARTYLEDGERNAME>${sanitizedPartyName}</PARTYLEDGERNAME>
                                <VOUCHERNUMBER>${_escapeXml(orderData.orderReference)}</VOUCHERNUMBER>
                                <BASICBUYERNAME>${sanitizedBuyerName}</BASICBUYERNAME>
                                <REFERENCE>${_escapeXml(orderData.orderReference)}</REFERENCE>
                                <PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW>
                                <NARRATION>${_escapeXml(orderData.narration)}</NARRATION>
                                ${inventoryEntriesXml}
                                <LEDGERENTRIES.LIST>
                                    <LEDGERNAME>${sanitizedPartyName}</LEDGERNAME>
                                    <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
                                    <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
                                    <AMOUNT>-${totalNetValue.toFixed(2)}</AMOUNT>
                                </LEDGERENTRIES.LIST>
                                ${taxAndDiscountLedgerEntriesXml}
                            </VOUCHER>
                        </TALLYMESSAGE>
                    </REQUESTDATA>
                </IMPORTDATA>
            </BODY>
        </ENVELOPE>
        `;
    },


    /**
     * =======================================================================
     * PUBLIC METHODS
     * =======================================================================
     */
    
    importLedger: async function(ledgerData) {
        try {
            const settings = this._getTallySettings();
            if (!settings || !settings.companyName) {
                throw new Error("Company Name not found in settings. Please connect to the company first.");
            }
            const xmlRequest = this._createLedgerXML(ledgerData, settings.companyName);
            const response = await this._sendRequest(xmlRequest);
            return this._parseImportResponse(response);
        } catch (error) {
            console.error("Failed to import ledger:", error);
            return { success: false, message: error.message };
        }
    },

    importSalesOrder: async function(orderData) {
        try {
            const settings = this._getTallySettings();
            if (!settings || !settings.companyName) {
                throw new Error("Company Name not found in settings. Please connect to a company first by clicking Refresh.");
            }
            
            const xmlRequest = this._createSalesOrderXML(orderData, settings.companyName);
            
            // console.log("Sending XML to Tally for Sales Order:", xmlRequest); // Uncomment for debugging
            const response = await this._sendRequest(xmlRequest);
            return this._parseImportResponse(response);
        } catch (error) {
            console.error("Failed to import sales order:", error);
            return { success: false, message: error.message };
        }
    }
};