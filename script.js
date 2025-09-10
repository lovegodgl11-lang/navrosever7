// Global data arrays
let orders = [];
let customerData = {};
let reminders = [];
let expenses = [];
let investments = [];
let workerProduction = [];
let napBookData = [];
let alertSettings = {};
let marketItems = [];
let alterations = []; // New array for alteration data
let editingOrderId = null;
let editingAlterationId = null;
let editingReminderId = null;
let editingNapId = null;
let editingProductionId = null;
let editingEstimatorId = null;
let editingExpenseId = null;
let editingInvestmentId = null;
let activeProcesses = {}; // New object to track work time processes

// Utility functions
function uid() { return Date.now() + Math.floor(Math.random() * 1000); }
function escapeHtml(text) { return text ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;") : ''; }
function toYMD(dateString) { return dateString ? new Date(dateString).toISOString().slice(0, 10) : 'N/A'; }
function todayYMD() { return new Date().toISOString().slice(0, 10); }
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

// Function to handle payment
function receivePayment(id, type) {
    const amount = prompt("Enter amount received:");
    if (amount === null || isNaN(amount) || parseFloat(amount) <= 0) {
        return;
    }
    const numericAmount = parseFloat(amount);
    let transaction = {};

    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (!order) { showToast('Order not found!'); return; }
        const currentPaid = parseFloat(order.receivedPayment || 0);
        order.receivedPayment = (currentPaid + numericAmount).toFixed(2);
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: order.customerName,
            mobile: order.mobile,
            type: 'Payment Received',
            notes: `Payment received for order no. ${order.orderNo}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'order'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for order ${order.orderNo}`);
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (!alteration) { showToast('Alteration not found!'); return; }
        const currentPaid = parseFloat(alteration.receivedPayment || 0);
        alteration.receivedPayment = (currentPaid + numericAmount).toFixed(2);
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: alteration.customerName,
            mobile: alteration.mobile,
            type: 'Payment Received',
            notes: `Payment received for alteration on ${alteration.date}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'alteration'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for alteration`);
    }
    saveAll();
    fillOrdersTable();
}

function toggleCompleteStatus(id, type) {
    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (order) {
            order.isComplete = !order.isComplete;
            saveAll();
            showToast(`Order status updated to ${order.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (alteration) {
            alteration.isComplete = !alteration.isComplete;
            saveAll();
            showToast(`Alteration status updated to ${alteration.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    }
}

// Data Management
function saveAll() {
    const data = { orders, customerData, reminders, expenses, investments, workerProduction, napBookData, alertSettings, alterations, marketItems };
    localStorage.setItem('ns_app_data', JSON.stringify(data));
    localStorage.setItem('ns_app_settings', JSON.stringify({ theme: document.body.classList.contains('theme-dark') ? 'dark' : 'light', fontSize: document.body.classList.contains('text-lg') ? 'lg' : (document.body.classList.contains('text-sm') ? 'sm' : 'base') }));
}

function loadAll() {
    try {
        const storedData = JSON.parse(localStorage.getItem('ns_app_data'));
        if (storedData) {
            orders = storedData.orders || [];
            customerData = storedData.customerData || {};
            reminders = storedData.reminders || [];
            expenses = storedData.expenses || [];
            investments = storedData.investments || [];
            workerProduction = storedData.workerProduction || [];
            napBookData = storedData.napBookData || [];
            alertSettings = storedData.alertSettings || {};
            alterations = storedData.alterations || [];
            marketItems = storedData.marketItems || [];
        }
        const storedSettings = JSON.parse(localStorage.getItem('ns_app_settings'));
        if (storedSettings) {
            if (storedSettings.theme === 'dark') {
                document.body.classList.add('theme-dark');
            } else {
                document.body.classList.remove('theme-dark');
            }
            document.body.classList.remove('text-sm', 'text-base', 'text-lg');
            if (storedSettings.fontSize === 'sm') {
                document.body.classList.add('text-sm');
            } else if (storedSettings.fontSize === 'lg') {
                document.body.classList.add('text-lg');
            } else {
                document.body.classList.add('text-base');
            }
        }
    } catch (e) {
        console.error("Failed to load data from localStorage", e);
    }
}

// --- Tab Rendering Functions ---

// Dashboard
function renderDashboard() {
    const appContent = document.getElementById('app-content');
    const totalOrders = orders.length;
    const totalAlterations = alterations.length;
    const totalIncome = orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;
    const totalDue = orders.reduce((sum, o) => sum + (parseFloat(o.totalAmount || 0) - parseFloat(o.receivedPayment || 0)), 0) + alterations.reduce((sum, a) => sum + (parseFloat(a.amount || 0) - parseFloat(a.receivedPayment || 0)), 0);
    const totalComplete = orders.filter(o => o.isComplete).length + alterations.filter(a => a.isComplete).length;
    const totalPending = totalOrders + totalAlterations - totalComplete;
    const totalCustomers = Object.keys(customerData).length;

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Dashboard</h2>
        <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100 cursor-pointer" onclick="navigateToTab('orders')"><h4 class="text-sm text-blue-700">Total Orders</h4><p class="text-2xl font-bold mt-1 text-blue-800">${totalOrders + totalAlterations}</p></div>
            <div class="p-4 border rounded shadow-sm bg-green-100 cursor-pointer" onclick="navigateToTab('payments')"><h4 class="text-sm text-green-700">Total Income</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${totalIncome.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-red-100 cursor-pointer" onclick="navigateToTab('payments')"><h4 class="text-sm text-red-700">Total Expense</h4><p class="text-2xl font-bold mt-1 text-red-800">₹${totalExpense.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-yellow-100 cursor-pointer" onclick="navigateToTab('orders')"><h4 class="text-sm text-yellow-700">Total Due</h4><p class="text-2xl font-bold mt-1 text-yellow-800">₹${totalDue.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-purple-100 cursor-pointer" onclick="navigateToTab('orders')"><h4 class="text-sm text-purple-700">Completed Orders</h4><p class="text-2xl font-bold mt-1 text-purple-800">${totalComplete}</p></div>
            <div class="p-4 border rounded shadow-sm bg-orange-100 cursor-pointer" onclick="navigateToTab('orders')"><h4 class="text-sm text-orange-700">Pending Orders</h4><p class="text-2xl font-bold mt-1 text-orange-800">${totalPending}</p></div>
        </div>
    `;
}

// Orders
function renderOrdersTable() {
    const appContent = document.getElementById('app-content');
    const allItems = [...orders.map(o => ({ ...o, isOrder: true })), ...alterations.map(a => ({ ...a, isAlteration: true }))];
    const totalAmountDue = allItems.reduce((sum, item) => {
        if (item.isOrder) {
            return sum + (parseFloat(item.totalAmount || 0) - parseFloat(item.receivedPayment || 0));
        }
        return sum + (parseFloat(item.amount || 0) - parseFloat(item.receivedPayment || 0));
    }, 0);

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Orders & Alterations</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100"><h4 class="text-sm text-blue-700">Total Records</h4><p class="text-2xl font-bold mt-1 text-blue-800">${orders.length + alterations.length}</p></div>
            <div class="p-4 border rounded shadow-sm bg-red-100"><h4 class="text-sm text-red-700">Total Amount Due</h4><p class="text-2xl font-bold mt-1 text-red-800">₹${totalAmountDue.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-green-100"><h4 class="text-sm text-green-700">Total Received</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${(orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0)).toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-3">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Records</h3>
                <input type="text" id="order-search" class="form-input w-48" placeholder="Search orders..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Order No./Type</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Total</th><th class="py-2 px-3 border-b">Paid</th><th class="py-2 px-3 border-b">Due</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="orders-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('order-search').addEventListener('input', fillOrdersTable);
    fillOrdersTable();
}

function fillOrdersTable() {
    const tbody = document.getElementById('orders-tbody');
    const searchValue = document.getElementById('order-search').value.toLowerCase();
    const allItems = [...orders.map(o => ({ ...o, type: 'order', displayId: o.orderNo })), ...alterations.map(a => ({ ...a, type: 'alteration', displayId: `ALT-${a.id}` }))];

    const filteredItems = allItems.filter(item =>
        (item.customerName && item.customerName.toLowerCase().includes(searchValue)) ||
        (item.mobile && item.mobile.includes(searchValue)) ||
        (item.displayId && item.displayId.toLowerCase().includes(searchValue))
    ).sort((a, b) => new Date(b.date || b.bookingDate) - new Date(a.date || a.bookingDate));

    if (filteredItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-4 text-center text-gray-500">No records found.</td></tr>`;
        return;
    }

    const rows = filteredItems.map(item => {
        let totalAmount, paid, dueAmount, status, notes;
        if (item.type === 'order') {
            totalAmount = parseFloat(item.totalAmount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.orderType;
        } else { // alteration
            totalAmount = parseFloat(item.amount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.notes;
        }

        const statusColor = status === 'Completed' ? 'text-green-600' : 'text-red-600';

        const isProcessing = activeProcesses[item.id];
        const processButton = isProcessing
            ? `<button class="small-btn primary" onclick="stopProcess('${item.id}', '${item.type}', '${item.customerName}')">Stop Process</button>`
            : `<button class="small-btn ghost" onclick="startProcess('${item.id}', '${item.type}')">Start Process</button>`;

        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(item.date || item.bookingDate)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.displayId)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.customerName)}</td>
                <td class="py-2 px-3 border-b">₹${totalAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${paid.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${dueAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${status}</td>
                <td class="py-2 px-3 border-b flex gap-1">
                    <button class="small-btn ghost" onclick="editItem('${item.id}', '${item.type}')">Edit</button>
                    <button class="small-btn ghost" onclick="deleteItem('${item.id}', '${item.type}')">Del</button>
                    <button class="small-btn primary" onclick="receivePayment('${item.id}', '${item.type}')">Pay</button>
                    ${processButton}
                </td>
            </tr>
        `;
    }).join('');
    tbody.innerHTML = rows;
}


// New Suit Order
function renderNewOrderForm() {
    const appContent = document.getElementById('app-content');
    const newOrderNo = 'ORD-' + uid();
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">New Suit Order</h2>
        <div class="table-wrap p-4">
            <form id="order-form" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">Order No.</label><input type="text" id="order-no" class="form-input" value="${newOrderNo}" readonly required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Order Type</label><select id="order-type" class="form-select" required><option value="Suit">Suit</option><option value="Shirt">Shirt</option><option value="Pant">Pant</option><option value="Lehenga">Lehenga</option><option value="Blouse">Blouse</option></select></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Name</label><input type="text" id="customer-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Mobile</label><input type="tel" id="customer-mobile" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Booking Date</label><input type="date" id="booking-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Delivery Date</label><input type="date" id="delivery-date" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Total Amount</label><input type="number" id="total-amount" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Received Payment</label><input type="number" id="received-payment" class="form-input" value="0"></div>
                    <div><label class="block text-sm font-medium text-gray-700">Alteration Amount</label><input type="number" id="alteration-amount" class="form-input" value="0"></div>
                    <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="is-complete-toggle"><span class="toggle-slider"></span></label></div>
                </div>
                <div><label class="block text-sm font-medium text-gray-700">Notes</label><textarea id="order-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary w-full">Save Order</button>
            </form>
        </div>
    `;
    document.getElementById('order-form').addEventListener('submit', handleOrderSubmit);
}
function handleOrderSubmit(e) {
    e.preventDefault();
    const newOrder = {
        id: editingOrderId || uid(), orderNo: document.getElementById('order-no').value, orderType: document.getElementById('order-type').value, customerName: document.getElementById('customer-name').value, mobile: document.getElementById('customer-mobile').value,
        bookingDate: document.getElementById('booking-date').value, deliveryDate: document.getElementById('delivery-date').value, totalAmount: document.getElementById('total-amount').value, receivedPayment: document.getElementById('received-payment').value,
        alterationAmount: document.getElementById('alteration-amount').value, isComplete: document.getElementById('is-complete-toggle').checked, notes: document.getElementById('order-notes').value
    };
    if (editingOrderId) { orders = orders.map(o => o.id === editingOrderId ? newOrder : o); editingOrderId = null; showToast('Order updated!'); } else { orders.push(newOrder); showToast('Order saved!'); }
    saveAll(); document.getElementById('order-form').reset();
    const customer = { name: newOrder.customerName, mobile: newOrder.mobile };
    if (!customerData[newOrder.mobile]) { customerData[newOrder.mobile] = customer; saveAll(); }
}
function editItem(id, type) {
    if (type === 'order') {
        editOrder(id);
    } else if (type === 'alteration') {
        editAlteration(id);
    }
}
function editOrder(id) {
    renderNewOrderForm();
    const orderToEdit = orders.find(o => o.id === Number(id));
    if (!orderToEdit) { showToast('Order not found!'); return; }
    document.getElementById('order-no').value = orderToEdit.orderNo; document.getElementById('order-no').disabled = true; document.getElementById('order-type').value = orderToEdit.orderType;
    document.getElementById('customer-name').value = orderToEdit.customerName; document.getElementById('customer-mobile').value = orderToEdit.mobile; document.getElementById('booking-date').value = toYMD(orderToEdit.bookingDate);
    document.getElementById('delivery-date').value = toYMD(orderToEdit.deliveryDate); document.getElementById('total-amount').value = orderToEdit.totalAmount; document.getElementById('received-payment').value = orderToEdit.receivedPayment;
    document.getElementById('is-complete-toggle').checked = orderToEdit.isComplete;
    document.getElementById('order-notes').value = orderToEdit.notes; document.getElementById('alteration-amount').value = orderToEdit.alterationAmount || 0;
    editingOrderId = Number(id);
    showToast('Editing order...');
}
function deleteItem(id, type) { if (confirm('Are you sure you want to delete this record?')) { if (type === 'order') { orders = orders.filter(o => o.id !== Number(id)); } else if (type === 'alteration') { alterations = alterations.filter(a => a.id !== Number(id)); } saveAll(); showToast('Record deleted!'); fillOrdersTable(); } }
// Alterations
function renderAlterationsForm() {
    editingAlterationId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alterations</h2>
        <div class="table-wrap mb-4 p-3">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Alteration</h3>
            <form id="alteration-form" class="space-y-3">
                <div><label class="text-sm">Customer Name</label><input type="text" id="alt-customer-name" class="form-input" required /></div>
                <div><label class="text-sm">Mobile Number</label><input type="tel" id="alt-mobile" class="form-input" required /></div>
                <div><label class="text-sm">Item</label><input type="text" id="alt-item" class="form-input" placeholder="e.g., Suit, Shirt" required /></div>
                <div><label class="text-sm">Alteration Details</label><textarea id="alt-notes" class="form-textarea" required></textarea></div>
                <div><label class="text-sm">Date</label><input type="date" id="alt-date" class="form-input" value="${todayYMD()}" required /></div>
                <div><label class="text-sm">Amount (₹)</label><input type="number" id="alt-amount" class="form-input" value="0" required /></div>
                <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="alt-is-complete-toggle"><span class="toggle-slider"></span></label></div>
                <button type="submit" class="small-btn primary">Save Alteration</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditAlteration()" id="cancel-alt-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-3">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h3 class="text-xl font-semibold">Alteration History</h3>
                <div class="flex gap-2 w-full md:w-auto">
                    <input type="date" id="alt-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="alt-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="alt-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Details</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="alteration-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('alteration-form').addEventListener('submit', handleAlterationSubmit);
    document.getElementById('alt-search').addEventListener('input', fillAlterationsTable);
    document.getElementById('alt-filter-from').addEventListener('change', fillAlterationsTable);
    document.getElementById('alt-filter-to').addEventListener('change', fillAlterationsTable);
    fillAlterationsTable();
}

function handleAlterationSubmit(e) {
    e.preventDefault();
    const newAlteration = {
        id: editingAlterationId || uid(),
        date: document.getElementById('alt-date').value,
        customerName: document.getElementById('alt-customer-name').value,
        mobile: document.getElementById('alt-mobile').value,
        item: document.getElementById('alt-item').value,
        notes: document.getElementById('alt-notes').value,
        amount: parseFloat(document.getElementById('alt-amount').value || 0),
        isComplete: document.getElementById('alt-is-complete-toggle').checked
    };
    if (editingAlterationId) {
        alterations = alterations.map(alt => alt.id === Number(editingAlterationId) ? newAlteration : alt);
        showToast('Alteration updated.');
    } else {
        alterations.push(newAlteration);
        showToast('Alteration saved.');
    }
    editingAlterationId = null;
    document.getElementById('cancel-alt-btn').style.display = 'none';
    saveAll();
    fillAlterationsTable();
    document.getElementById('alteration-form').reset();
    const customer = { name: newAlteration.customerName, mobile: newAlteration.mobile };
    if (!customerData[newAlteration.mobile]) { customerData[newAlteration.mobile] = customer; saveAll(); }
}

function fillAlterationsTable() {
    const tbody = document.getElementById('alteration-tbody');
    const search = document.getElementById('alt-search').value.toLowerCase();
    const fromDate = document.getElementById('alt-filter-from').value;
    const toDate = document.getElementById('alt-filter-to').value;
    const filteredAlterations = alterations
        .filter(alt => {
            const matchesSearch = alt.customerName.toLowerCase().includes(search) || alt.mobile.includes(search) || alt.item.toLowerCase().includes(search) || alt.notes.toLowerCase().includes(search);
            const matchesDate = (!fromDate || alt.date >= fromDate) && (!toDate || alt.date <= toDate);
            return matchesSearch && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const rows = filteredAlterations.map(alt => {
        const statusColor = alt.isComplete ? 'text-green-600' : 'text-red-600';
        return `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(alt.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.customerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.item)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.notes)}</td>
            <td class="py-2 px-3 border-b">₹${alt.amount.toFixed(2)}</td>
            <td class="py-2 px-3 border-b ${statusColor}">${alt.isComplete ? 'Completed' : 'Pending'}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editAlteration('${alt.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteAlteration('${alt.id}')">Del</button></td>
        </tr>
    `}).join('');
    tbody.innerHTML = rows || `<tr><td colspan="7" class="py-4 text-center text-gray-500">No alteration entries found.</td></tr>`;
}

function editAlteration(id) {
    const alterationToEdit = alterations.find(alt => alt.id === Number(id));
    if (!alterationToEdit) { showToast('Alteration not found!'); return; }
    document.getElementById('alt-customer-name').value = alterationToEdit.customerName;
    document.getElementById('alt-mobile').value = alterationToEdit.mobile;
    document.getElementById('alt-item').value = alterationToEdit.item;
    document.getElementById('alt-notes').value = alterationToEdit.notes;
    document.getElementById('alt-date').value = alterationToEdit.date;
    document.getElementById('alt-amount').value = alterationToEdit.amount;
    document.getElementById('alt-is-complete-toggle').checked = alterationToEdit.isComplete;
    editingAlterationId = id;
    document.getElementById('cancel-alt-btn').style.display = 'inline-block';
    showToast('Editing alteration...');
}

function cancelEditAlteration() {
    editingAlterationId = null;
    document.getElementById('alteration-form').reset();
    document.getElementById('cancel-alt-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteAlteration(id) {
    if (confirm('Are you sure you want to delete this alteration entry?')) {
        alterations = alterations.filter(alt => alt.id !== Number(id));
        saveAll();
        showToast('Alteration deleted.');
        fillAlterationsTable();
    }
}

// Payments Tab
function renderPayments() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Payments Ledgers</h2>
        <div class="flex gap-4 mb-8">
            <button class="btn btn-primary" onclick="showExpenseLedger()">Expense Ledger</button>
            <button class="btn btn-primary" onclick="showInvestmentLedger()">Investment Ledger</button>
        </div>
        <div id="ledger-view">
            <p class="text-gray-500">Please select a ledger to view details.</p>
        </div>
    `;
}

function showExpenseLedger() {
    editingExpenseId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Expense Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Expense</h4>
            <form id="expense-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="exp-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Category</label><select id="exp-type" class="form-select" required>
                        <option value="">Select Category</option>
                        <option value="Home Bill">Home Bill</option>
                        <option value="Foods">Foods</option>
                        <option value="Shop Bills">Shop Bills</option>
                        <option value="Shop Material">Shop Material</option>
                        <option value="Worker Salary">Worker Salary</option>
                        <option value="School Fee">School Fee</option>
                        <option value="Extra Expense">Extra Expense</option>
                    </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="exp-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="exp-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Expense</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditExpense()" id="cancel-exp-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h4 class="font-semibold text-lg">Expense History</h4>
                <div class="flex gap-2 w-full md:w-auto">
                    <select id="exp-filter-category" class="form-select w-full md:w-auto">
                        <option value="">All Categories</option>
                        <option value="Home Bill">Home Bill</option>
                        <option value="Foods">Foods</option>
                        <option value="Shop Bills">Shop Bills</option>
                        <option value="Shop Material">Shop Material</option>
                        <option value="Worker Salary">Worker Salary</option>
                        <option value="School Fee">School Fee</option>
                        <option value="Extra Expense">Extra Expense</option>
                    </select>
                    <input type="date" id="exp-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="exp-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="exp-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Category</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="expense-tbody"></tbody>
                    <tfoot id="expense-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('expense-form').addEventListener('submit', handleExpenseSubmit);
    document.getElementById('exp-search').addEventListener('input', fillExpensesTable);
    document.getElementById('exp-filter-from').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-to').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-category').addEventListener('change', fillExpensesTable);
    fillExpensesTable();
}

function handleExpenseSubmit(e) {
    e.preventDefault();
    const newExpense = {
        id: editingExpenseId || uid(),
        date: document.getElementById('exp-date').value,
        type: document.getElementById('exp-type').value,
        notes: document.getElementById('exp-notes').value,
        amount: parseFloat(document.getElementById('exp-amount').value || 0)
    };
    if (editingExpenseId) {
        expenses = expenses.map(exp => exp.id === Number(editingExpenseId) ? newExpense : exp);
        showToast('Expense updated.');
    } else {
        expenses.push(newExpense);
        showToast('Expense saved.');
    }
    editingExpenseId = null;
    document.getElementById('cancel-exp-btn').style.display = 'none';
    saveAll();
    fillExpensesTable();
    document.getElementById('expense-form').reset();
}

function cancelEditExpense() {
    editingExpenseId = null;
    document.getElementById('expense-form').reset();
    document.getElementById('cancel-exp-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        expenses = expenses.filter(exp => exp.id !== Number(id));
        saveAll();
        showToast('Expense deleted.');
        fillExpensesTable();
    }
}

function editExpense(id) {
    const expenseToEdit = expenses.find(exp => exp.id === Number(id));
    if (!expenseToEdit) { showToast('Expense not found!'); return; }
    document.getElementById('exp-date').value = expenseToEdit.date;
    document.getElementById('exp-type').value = expenseToEdit.type;
    document.getElementById('exp-notes').value = expenseToEdit.notes;
    document.getElementById('exp-amount').value = expenseToEdit.amount;
    editingExpenseId = id;
    document.getElementById('cancel-exp-btn').style.display = 'inline-block';
    showToast('Editing expense...');
}

function fillExpensesTable() {
    const tbody = document.getElementById('expense-tbody');
    const search = document.getElementById('exp-search').value.toLowerCase();
    const categoryFilter = document.getElementById('exp-filter-category').value;
    const fromDate = document.getElementById('exp-filter-from').value;
    const toDate = document.getElementById('exp-filter-to').value;
    let totalAmount = 0;
    const filteredExpenses = expenses
        .filter(e => {
            const matchesSearch = e.notes.toLowerCase().includes(search);
            const matchesCategory = !categoryFilter || e.type === categoryFilter;
            const matchesDate = (!fromDate || e.date >= fromDate) && (!toDate || e.date <= toDate);
            return matchesSearch && matchesCategory && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    if (filteredExpenses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">No expenses found.</td></tr>`;
        document.getElementById('expense-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹0.00</td><td class="py-2 px-3 border-t-2"></td></tr>`;
        return;
    }
    const rows = filteredExpenses.map(e => {
        totalAmount += parseFloat(e.amount);
        return `<tr>
            <td class="py-2 px-3 border-b">${toYMD(e.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(e.type)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(e.notes)}</td>
            <td class="py-2 px-3 border-b">₹${parseFloat(e.amount).toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editExpense('${e.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteExpense('${e.id}')">Del</button></td>
        </tr>`;
    }).join('');
    tbody.innerHTML = rows;
    document.getElementById('expense-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹${totalAmount.toFixed(2)}</td><td class="py-2 px-3 border-t-2"></td></tr>`;
}

// Investment Ledger
function showInvestmentLedger() {
    editingInvestmentId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalInvestment = investments.reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Investment Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Investment</h4>
            <form id="investment-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="inv-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Category</label><select id="inv-type" class="form-select" required>
                        <option value="">Select Category</option>
                        <option value="New Machine">New Machine</option>
                        <option value="Shop Renovation">Shop Renovation</option>
                        <option value="Tools">Tools</option>
                        <option value="Advertisement">Advertisement</option>
                        <option value="Other">Other</option>
                    </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="inv-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="inv-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Investment</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditInvestment()" id="cancel-inv-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h4 class="font-semibold text-lg mb-4">Investment History</h4>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Category</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="investment-tbody"></tbody>
                    <tfoot id="investment-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('investment-form').addEventListener('submit', handleInvestmentSubmit);
    fillInvestmentsTable();
}

function handleInvestmentSubmit(e) {
    e.preventDefault();
    const newInvestment = {
        id: editingInvestmentId || uid(),
        date: document.getElementById('inv-date').value,
        type: document.getElementById('inv-type').value,
        notes: document.getElementById('inv-notes').value,
        amount: parseFloat(document.getElementById('inv-amount').value || 0)
    };
    if (editingInvestmentId) {
        investments = investments.map(inv => inv.id === Number(editingInvestmentId) ? newInvestment : inv);
        showToast('Investment updated.');
    } else {
        investments.push(newInvestment);
        showToast('Investment saved.');
    }
    editingInvestmentId = null;
    document.getElementById('cancel-inv-btn').style.display = 'none';
    saveAll();
    fillInvestmentsTable();
    document.getElementById('investment-form').reset();
}

function cancelEditInvestment() {
    editingInvestmentId = null;
    document.getElementById('investment-form').reset();
    document.getElementById('cancel-inv-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteInvestment(id) {
    if (confirm('Are you sure you want to delete this investment?')) {
        investments = investments.filter(inv => inv.id !== Number(id));
        saveAll();
        showToast('Investment deleted.');
        fillInvestmentsTable();
    }
}

function editInvestment(id) {
    const investmentToEdit = investments.find(inv => inv.id === Number(id));
    if (!investmentToEdit) { showToast('Investment not found!'); return; }
    document.getElementById('inv-date').value = investmentToEdit.date;
    document.getElementById('inv-type').value = investmentToEdit.type;
    document.getElementById('inv-notes').value = investmentToEdit.notes;
    document.getElementById('inv-amount').value = investmentToEdit.amount;
    editingInvestmentId = id;
    document.getElementById('cancel-inv-btn').style.display = 'inline-block';
    showToast('Editing investment...');
}

function fillInvestmentsTable() {
    const tbody = document.getElementById('investment-tbody');
    let totalAmount = 0;
    const sortedInvestments = investments.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (sortedInvestments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">No investments found.</td></tr>`;
        document.getElementById('investment-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹0.00</td><td class="py-2 px-3 border-t-2"></td></tr>`;
        return;
    }
    const rows = sortedInvestments.map(i => {
        totalAmount += parseFloat(i.amount);
        return `<tr>
            <td class="py-2 px-3 border-b">${toYMD(i.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(i.type)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(i.notes)}</td>
            <td class="py-2 px-3 border-b">₹${parseFloat(i.amount).toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editInvestment('${i.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteInvestment('${i.id}')">Del</button></td>
        </tr>`;
    }).join('');
    tbody.innerHTML = rows;
    document.getElementById('investment-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹${totalAmount.toFixed(2)}</td><td class="py-2 px-3 border-t-2"></td></tr>`;
}

// Reminders
function renderReminders() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Reminders</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Reminder</h3>
            <form id="reminder-form" class="space-y-3">
                <div><label class="text-sm">Reminder Title</label><input type="text" id="reminder-title" class="form-input" required /></div>
                <div><label class="text-sm">Notes</label><textarea id="reminder-notes" class="form-textarea"></textarea></div>
                <div><label class="text-sm">Due Date</label><input type="date" id="reminder-date" class="form-input" required /></div>
                <div><label class="text-sm">Due Time</label><input type="time" id="reminder-time" class="form-input" /></div>
                <button type="submit" class="btn btn-primary">Save Reminder</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">All Reminders</h3>
            <ul id="reminder-list" class="space-y-2"></ul>
        </div>
    `;
    document.getElementById('reminder-form').addEventListener('submit', handleReminderSubmit);
    fillRemindersList();
}

function handleReminderSubmit(e) {
    e.preventDefault();
    const newReminder = {
        id: editingReminderId || uid(),
        title: document.getElementById('reminder-title').value,
        notes: document.getElementById('reminder-notes').value,
        date: document.getElementById('reminder-date').value,
        time: document.getElementById('reminder-time').value,
        isCompleted: false
    };
    if (editingReminderId) {
        reminders = reminders.map(rem => rem.id === Number(editingReminderId) ? newReminder : rem);
        showToast('Reminder updated.');
    } else {
        reminders.push(newReminder);
        showToast('Reminder saved!');
    }
    editingReminderId = null;
    saveAll();
    fillRemindersList();
    document.getElementById('reminder-form').reset();
}

function fillRemindersList() {
    const list = document.getElementById('reminder-list');
    const sortedReminders = reminders.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (sortedReminders.length === 0) {
        list.innerHTML = `<li class="text-center text-gray-500 py-4">No reminders scheduled.</li>`;
        return;
    }
    const items = sortedReminders.map(rem => {
        const isPastDue = new Date(rem.date) < new Date(todayYMD());
        const dateColor = isPastDue ? 'text-red-500' : 'text-gray-500';
        return `
            <li class="p-4 border rounded shadow-sm bg-white flex justify-between items-start">
                <div>
                    <h4 class="font-bold text-lg">${escapeHtml(rem.title)}</h4>
                    <p class="text-gray-600">${escapeHtml(rem.notes)}</p>
                    <p class="text-sm ${dateColor}">Due: ${toYMD(rem.date)} ${rem.time || ''}</p>
                </div>
                <div class="flex gap-2">
                    <button class="small-btn ghost" onclick="deleteReminder('${rem.id}')">Del</button>
                    <button class="small-btn ghost" onclick="editReminder('${rem.id}')">Edit</button>
                </div>
            </li>
        `;
    }).join('');
    list.innerHTML = items;
}

function editReminder(id) {
    const reminderToEdit = reminders.find(rem => rem.id === Number(id));
    if (!reminderToEdit) { showToast('Reminder not found!'); return; }
    document.getElementById('reminder-title').value = reminderToEdit.title;
    document.getElementById('reminder-notes').value = reminderToEdit.notes;
    document.getElementById('reminder-date').value = reminderToEdit.date;
    document.getElementById('reminder-time').value = reminderToEdit.time;
    editingReminderId = id;
    showToast('Editing reminder...');
}

function deleteReminder(id) {
    if (confirm('Are you sure you want to delete this reminder?')) {
        reminders = reminders.filter(rem => rem.id !== Number(id));
        saveAll();
        showToast('Reminder deleted.');
        fillRemindersList();
    }
}

// Alerts
function renderAlerts() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alerts</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Alert Settings</h3>
            <div class="space-y-4">
                <div class="flex items-center gap-2">
                    <label class="text-sm font-medium text-gray-700">Receive alerts for pending orders?</label>
                    <label class="toggle-switch"><input type="checkbox" id="pending-orders-toggle"><span class="toggle-slider"></span></label>
                </div>
                <div class="flex items-center gap-2">
                    <label class="text-sm font-medium text-gray-700">Receive alerts for payments due?</label>
                    <label class="toggle-switch"><input type="checkbox" id="payments-due-toggle"><span class="toggle-slider"></span></label>
                </div>
                <div>
                    <button class="btn btn-primary" onclick="saveAlertSettings()">Save Settings</button>
                </div>
            </div>
        </div>
    `;
    // Load current settings
    document.getElementById('pending-orders-toggle').checked = alertSettings.pendingOrders || false;
    document.getElementById('payments-due-toggle').checked = alertSettings.paymentsDue || false;
}

function saveAlertSettings() {
    alertSettings = {
        pendingOrders: document.getElementById('pending-orders-toggle').checked,
        paymentsDue: document.getElementById('payments-due-toggle').checked
    };
    saveAll();
    showToast('Alert settings saved!');
}

// AI Suggestions
function renderAISuggestions() {
    const appContent = document.getElementById('app-content');
    const bestSellingItems = getBestSellingItems();
    const customersWithOverduePayments = getCustomersWithOverduePayments();
    const workerSummary = getWorkerProductionSummary();
    const processTimes = getOrderProcessTimes();
    
    let bestSellingHtml = bestSellingItems.length > 0 ? bestSellingItems.map(item => `<li class="p-2 border-b last:border-b-0">${escapeHtml(item.name)}: ${item.count} orders</li>`).join('') : '<li class="text-gray-500">No data available.</li>';
    let overduePaymentsHtml = customersWithOverduePayments.length > 0 ? customersWithOverduePayments.map(cust => `<li class="p-2 border-b last:border-b-0">${escapeHtml(cust.name)} (${escapeHtml(cust.mobile)}): ₹${cust.due.toFixed(2)} due</li>`).join('') : '<li class="text-gray-500">No overdue payments.</li>';
    let workerSummaryHtml = workerSummary.length > 0 ? workerSummary.map(worker => `<li class="p-2 border-b last:border-b-0">${escapeHtml(worker.name)}: ${worker.totalItems} items completed</li>`).join('') : '<li class="text-gray-500">No production data.</li>';
    let processTimesHtml = processTimes.length > 0 ? processTimes.map(p => `<li class="p-2 border-b last:border-b-0">Order ${p.displayId}: ${formatTime(p.processTime)}</li>`).join('') : '<li class="text-gray-500">No process time data.</li>';

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">AI Suggestions</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="table-wrap p-4">
                <h3 class="text-xl font-semibold mb-3">Top Selling Items</h3>
                <ul class="list-none space-y-1">${bestSellingHtml}</ul>
            </div>
            <div class="table-wrap p-4">
                <h3 class="text-xl font-semibold mb-3">Customers with Due Payments</h3>
                <ul class="list-none space-y-1">${overduePaymentsHtml}</ul>
            </div>
            <div class="table-wrap p-4">
                <h3 class="text-xl font-semibold mb-3">Worker Production Summary</h3>
                <ul class="list-none space-y-1">${workerSummaryHtml}</ul>
            </div>
            <div class="table-wrap p-4">
                <h3 class="text-xl font-semibold mb-3">Order Process Times</h3>
                <ul class="list-none space-y-1">${processTimesHtml}</ul>
            </div>
        </div>
    `;
}

function getBestSellingItems() {
    const itemCounts = {};
    orders.forEach(order => {
        const itemType = order.orderType;
        itemCounts[itemType] = (itemCounts[itemType] || 0) + 1;
    });
    const sortedItems = Object.keys(itemCounts).sort((a, b) => itemCounts[b] - itemCounts[a]);
    return sortedItems.slice(0, 5).map(item => ({ name: item, count: itemCounts[item] }));
}

function getCustomersWithOverduePayments() {
    const overdue = orders.filter(o => !o.isComplete && parseFloat(o.totalAmount || 0) > parseFloat(o.receivedPayment || 0));
    return overdue.map(o => ({ name: o.customerName, mobile: o.mobile, due: parseFloat(o.totalAmount || 0) - parseFloat(o.receivedPayment || 0) }));
}

function getWorkerProductionSummary() {
    const productionSummary = {};
    workerProduction.forEach(item => {
        if (item.isComplete) {
            productionSummary[item.workerName] = (productionSummary[item.workerName] || 0) + 1;
        }
    });
    const sortedWorkers = Object.keys(productionSummary).sort((a, b) => productionSummary[b] - productionSummary[a]);
    return sortedWorkers.map(name => ({ name: name, totalItems: productionSummary[name] }));
}

function getOrderProcessTimes() {
    const allItems = [...orders.map(o => ({ ...o, type: 'order', displayId: o.orderNo })), ...alterations.map(a => ({ ...a, type: 'alteration', displayId: `ALT-${a.id}` }))];
    return allItems.filter(item => item.processTime).map(item => ({
        displayId: item.displayId,
        processTime: item.processTime
    })).sort((a, b) => b.processTime - a.processTime);
}

function formatTime(ms) {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    let result = '';
    if (hours > 0) result += `${hours}h `;
    if (minutes > 0) result += `${minutes}m `;
    result += `${seconds}s`;
    return result.trim();
}

function startProcess(id, type) {
    const item = type === 'order' ? orders.find(o => o.id === Number(id)) : alterations.find(a => a.id === Number(id));
    if (item && !activeProcesses[id]) {
        activeProcesses[id] = Date.now();
        showToast(`Process started for ${item.customerName || 'item'}`);
        fillOrdersTable(); // Refresh table to update button
    }
}

function stopProcess(id, type, workerName) {
    const item = type === 'order' ? orders.find(o => o.id === Number(id)) : alterations.find(a => a.id === Number(id));
    if (item && activeProcesses[id]) {
        const endTime = Date.now();
        const startTime = activeProcesses[id];
        const processTime = endTime - startTime;
        
        item.processTime = (item.processTime || 0) + processTime;

        // Add to worker production for tracking total time
        if (workerName) {
             workerProduction.push({
                id: uid(),
                workerName: workerName, // Placeholder for now, can be selected later
                item: item.orderType || item.item,
                date: todayYMD(),
                isComplete: true,
                processTime: processTime
            });
        }
        
        delete activeProcesses[id];
        saveAll();
        showToast(`Process stopped for ${item.customerName || 'item'}. Total time: ${formatTime(item.processTime)}`);
        fillOrdersTable();
    }
}

// Customer Profiles
function renderCustomerProfiles() {
    const appContent = document.getElementById('app-content');
    const customerList = Object.values(customerData);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Customer Profiles</h2>
        <div class="table-wrap p-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Customers</h3>
                <input type="text" id="customer-search" class="form-input w-48" placeholder="Search customers..." />
            </div>
            <ul id="customer-list" class="space-y-2"></ul>
        </div>
    `;
    document.getElementById('customer-search').addEventListener('input', fillCustomerList);
    fillCustomerList();
}

function fillCustomerList() {
    const list = document.getElementById('customer-list');
    const searchValue = document.getElementById('customer-search').value.toLowerCase();
    const customerList = Object.values(customerData);
    const filteredCustomers = customerList.filter(cust =>
        (cust.name && cust.name.toLowerCase().includes(searchValue)) ||
        (cust.mobile && cust.mobile.includes(searchValue))
    ).sort((a, b) => a.name.localeCompare(b.name));
    const items = filteredCustomers.map(cust => `
        <li class="p-4 border rounded shadow-sm bg-white flex justify-between items-center">
            <div>
                <h4 class="font-bold">${escapeHtml(cust.name)}</h4>
                <p class="text-gray-600 text-sm">Mobile: ${escapeHtml(cust.mobile)}</p>
            </div>
            <button class="small-btn ghost" onclick="viewCustomerHistory('${escapeHtml(cust.mobile)}')">View History</button>
        </li>
    `).join('');
    list.innerHTML = items || `<li class="text-center text-gray-500 py-4">No customers found.</li>`;
}

function viewCustomerHistory(mobile) {
    const appContent = document.getElementById('app-content');
    const customer = customerData[mobile];
    if (!customer) { showToast('Customer not found!'); return; }
    const customerOrders = orders.filter(o => o.mobile === mobile).sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
    const customerAlterations = alterations.filter(a => a.mobile === mobile).sort((a, b) => new Date(b.date) - new Date(a.date));
    const combinedHistory = [...customerOrders.map(o => ({ ...o, type: 'order' })), ...customerAlterations.map(a => ({ ...a, type: 'alteration' }))];
    combinedHistory.sort((a, b) => new Date(b.date || b.bookingDate) - new Date(a.date || a.bookingDate));
    const historyHtml = combinedHistory.length > 0 ? combinedHistory.map(item => `
        <li class="p-3 border-b last:border-b-0">
            <h4 class="font-semibold">${item.type === 'order' ? 'Order' : 'Alteration'} on ${toYMD(item.date || item.bookingDate)}</h4>
            <p class="text-sm">Item: ${escapeHtml(item.orderType || item.item)}</p>
            <p class="text-sm">Amount: ₹${(parseFloat(item.totalAmount || 0) + parseFloat(item.amount || 0)).toFixed(2)}</p>
            <p class="text-sm">Status: ${item.isComplete ? 'Completed' : 'Pending'}</p>
        </li>
    `).join('') : '<li class="text-gray-500 py-4 text-center">No history for this customer.</li>';

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Customer History</h2>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-2">${escapeHtml(customer.name)} (${escapeHtml(customer.mobile)})</h3>
            <ul class="list-none">${historyHtml}</ul>
            <button class="small-btn ghost mt-4" onclick="renderCustomerProfiles()">Back to All Customers</button>
        </div>
    `;
}

// Nap Book
function renderNapBook() {
    editingNapId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Nap Book</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Nap Entry</h3>
            <form id="nap-form" class="space-y-3">
                <div><label class="text-sm">Date</label><input type="date" id="nap-date" class="form-input" value="${todayYMD()}" required></div>
                <div><label class="text-sm">Notes</label><textarea id="nap-notes" class="form-textarea" placeholder="Enter notes here..." required></textarea></div>
                <button type="submit" class="btn btn-primary">Save Entry</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditNap()" id="cancel-nap-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">All Nap Entries</h3>
            <ul id="nap-list" class="space-y-2"></ul>
        </div>
    `;
    document.getElementById('nap-form').addEventListener('submit', handleNapSubmit);
    fillNapList();
}

function handleNapSubmit(e) {
    e.preventDefault();
    const newEntry = {
        id: editingNapId || uid(),
        date: document.getElementById('nap-date').value,
        notes: document.getElementById('nap-notes').value
    };
    if (editingNapId) {
        napBookData = napBookData.map(entry => entry.id === Number(editingNapId) ? newEntry : entry);
        showToast('Nap entry updated.');
    } else {
        napBookData.push(newEntry);
        showToast('Nap entry saved!');
    }
    editingNapId = null;
    document.getElementById('cancel-nap-btn').style.display = 'none';
    saveAll();
    fillNapList();
    document.getElementById('nap-form').reset();
}

function fillNapList() {
    const list = document.getElementById('nap-list');
    const sortedEntries = napBookData.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (sortedEntries.length === 0) {
        list.innerHTML = `<li class="text-center text-gray-500 py-4">No entries found.</li>`;
        return;
    }
    const items = sortedEntries.map(entry => `
        <li class="p-4 border rounded shadow-sm bg-white flex justify-between items-start">
            <div>
                <p class="text-sm text-gray-500">${toYMD(entry.date)}</p>
                <p class="text-gray-700">${escapeHtml(entry.notes)}</p>
            </div>
            <div class="flex gap-2">
                <button class="small-btn ghost" onclick="editNap('${entry.id}')">Edit</button>
                <button class="small-btn ghost" onclick="deleteNap('${entry.id}')">Del</button>
            </div>
        </li>
    `).join('');
    list.innerHTML = items;
}

function editNap(id) {
    const entryToEdit = napBookData.find(entry => entry.id === Number(id));
    if (!entryToEdit) { showToast('Entry not found!'); return; }
    document.getElementById('nap-date').value = entryToEdit.date;
    document.getElementById('nap-notes').value = entryToEdit.notes;
    editingNapId = id;
    document.getElementById('cancel-nap-btn').style.display = 'inline-block';
    showToast('Editing entry...');
}

function cancelEditNap() {
    editingNapId = null;
    document.getElementById('nap-form').reset();
    document.getElementById('cancel-nap-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteNap(id) {
    if (confirm('Are you sure you want to delete this nap entry?')) {
        napBookData = napBookData.filter(entry => entry.id !== Number(id));
        saveAll();
        showToast('Entry deleted.');
        fillNapList();
    }
}

// Shop Worker
function renderWorkerManager() {
    editingProductionId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Shop Worker Management</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Record Worker Production</h3>
            <form id="worker-production-form" class="space-y-3">
                <div><label class="text-sm">Worker Name</label><input type="text" id="worker-name" class="form-input" required /></div>
                <div><label class="text-sm">Item</label><input type="text" id="production-item" class="form-input" placeholder="e.g., Suit, Shirt, Alteration" required /></div>
                <div><label class="text-sm">Date Completed</label><input type="date" id="production-date" class="form-input" value="${todayYMD()}" required /></div>
                <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="production-is-complete-toggle"><span class="toggle-slider"></span></label></div>
                <button type="submit" class="btn btn-primary">Save Production</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Production History</h3>
            <div class="flex justify-end mb-4">
                <input type="text" id="production-search" class="form-input w-48" placeholder="Search production..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Worker</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="production-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('worker-production-form').addEventListener('submit', handleProductionSubmit);
    document.getElementById('production-search').addEventListener('input', fillProductionTable);
    fillProductionTable();
}

function handleProductionSubmit(e) {
    e.preventDefault();
    const newProduction = {
        id: editingProductionId || uid(),
        workerName: document.getElementById('worker-name').value,
        item: document.getElementById('production-item').value,
        date: document.getElementById('production-date').value,
        isComplete: document.getElementById('production-is-complete-toggle').checked
    };
    if (editingProductionId) {
        workerProduction = workerProduction.map(p => p.id === Number(editingProductionId) ? newProduction : p);
        showToast('Production updated.');
    } else {
        workerProduction.push(newProduction);
        showToast('Production saved!');
    }
    editingProductionId = null;
    saveAll();
    fillProductionTable();
    document.getElementById('worker-production-form').reset();
}

function fillProductionTable() {
    const tbody = document.getElementById('production-tbody');
    const searchValue = document.getElementById('production-search').value.toLowerCase();
    const filteredProduction = workerProduction.filter(p =>
        p.workerName.toLowerCase().includes(searchValue) ||
        p.item.toLowerCase().includes(searchValue)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));
    if (filteredProduction.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">No production entries found.</td></tr>`;
        return;
    }
    const rows = filteredProduction.map(p => {
        const statusColor = p.isComplete ? 'text-green-600' : 'text-red-600';
        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(p.date)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(p.workerName)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(p.item)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${p.isComplete ? 'Completed' : 'Pending'}</td>
                <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editProduction('${p.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteProduction('${p.id}')">Del</button></td>
            </tr>
        `;
    }).join('');
    tbody.innerHTML = rows;
}

function editProduction(id) {
    const productionToEdit = workerProduction.find(p => p.id === Number(id));
    if (!productionToEdit) { showToast('Entry not found!'); return; }
    document.getElementById('worker-name').value = productionToEdit.workerName;
    document.getElementById('production-item').value = productionToEdit.item;
    document.getElementById('production-date').value = productionToEdit.date;
    document.getElementById('production-is-complete-toggle').checked = productionToEdit.isComplete;
    editingProductionId = id;
    showToast('Editing production entry...');
}

function deleteProduction(id) {
    if (confirm('Are you sure you want to delete this production entry?')) {
        workerProduction = workerProduction.filter(p => p.id !== Number(id));
        saveAll();
        showToast('Entry deleted!');
        fillProductionTable();
    }
}

// Market Budget
function renderMarketEstimator() {
    editingEstimatorId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Market Estimator</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Market Item</h3>
            <form id="market-form" class="space-y-3">
                <div><label class="text-sm">Item Name</label><input type="text" id="market-item-name" class="form-input" required /></div>
                <div><label class="text-sm">Estimated Price (₹)</label><input type="number" id="market-item-price" class="form-input" required /></div>
                <div><label class="text-sm">Notes</label><textarea id="market-item-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary">Save Item</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Market List</h3>
            <div class="flex justify-end mb-4">
                <input type="text" id="market-search" class="form-input w-48" placeholder="Search items..." />
            </div>
            <ul id="market-list" class="space-y-2"></ul>
        </div>
    `;
    document.getElementById('market-form').addEventListener('submit', handleMarketSubmit);
    document.getElementById('market-search').addEventListener('input', fillMarketList);
    fillMarketList();
}

function handleMarketSubmit(e) {
    e.preventDefault();
    const newItem = {
        id: editingEstimatorId || uid(),
        name: document.getElementById('market-item-name').value,
        price: parseFloat(document.getElementById('market-item-price').value || 0),
        notes: document.getElementById('market-item-notes').value
    };
    if (editingEstimatorId) {
        marketItems = marketItems.map(item => item.id === Number(editingEstimatorId) ? newItem : item);
        showToast('Market item updated.');
    } else {
        marketItems.push(newItem);
        showToast('Market item saved!');
    }
    editingEstimatorId = null;
    saveAll();
    fillMarketList();
    document.getElementById('market-form').reset();
}

function fillMarketList() {
    const list = document.getElementById('market-list');
    const searchValue = document.getElementById('market-search').value.toLowerCase();
    const filteredItems = marketItems.filter(item =>
        item.name.toLowerCase().includes(searchValue) ||
        item.notes.toLowerCase().includes(searchValue)
    );
    const items = filteredItems.map(item => `
        <li class="p-4 border rounded shadow-sm bg-white flex justify-between items-start">
            <div>
                <h4 class="font-bold">${escapeHtml(item.name)}</h4>
                <p class="text-gray-600">Price: ₹${item.price.toFixed(2)}</p>
                <p class="text-sm text-gray-500">${escapeHtml(item.notes)}</p>
            </div>
            <div class="flex gap-2">
                <button class="small-btn ghost" onclick="editMarketItem('${item.id}')">Edit</button>
                <button class="small-btn ghost" onclick="deleteMarketItem('${item.id}')">Del</button>
            </div>
        </li>
    `).join('');
    list.innerHTML = items || `<li class="text-center text-gray-500 py-4">No market items found.</li>`;
}

function editMarketItem(id) {
    const itemToEdit = marketItems.find(item => item.id === Number(id));
    if (!itemToEdit) { showToast('Item not found!'); return; }
    document.getElementById('market-item-name').value = itemToEdit.name;
    document.getElementById('market-item-price').value = itemToEdit.price;
    document.getElementById('market-item-notes').value = itemToEdit.notes;
    editingEstimatorId = id;
    showToast('Editing market item...');
}

function deleteMarketItem(id) {
    if (confirm('Are you sure you want to delete this market item?')) {
        marketItems = marketItems.filter(item => item.id !== Number(id));
        saveAll();
        showToast('Item deleted.');
        fillMarketList();
    }
}

// Backup/Restore
function renderBackupRestore() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Backup & Restore</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Backup Data</h3>
            <p class="text-sm text-gray-600 mb-4">Click the button below to download a backup of all your app data.</p>
            <button class="btn btn-primary" onclick="backupData()">Download Backup</button>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Restore Data</h3>
            <p class="text-sm text-gray-600 mb-4">Upload a backup file to restore your data. <b>This will overwrite all current data.</b></p>
            <input type="file" id="restore-file" accept=".json" class="hidden" onchange="restoreData(event)" />
            <button class="btn btn-primary" onclick="document.getElementById('restore-file').click()">Choose File to Restore</button>
        </div>
    `;
}

function backupData() {
    const data = { orders, customerData, reminders, expenses, investments, workerProduction, napBookData, alertSettings, alterations, marketItems };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ns-app-backup-${todayYMD()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup downloaded successfully!');
}

function restoreData(event) {
    const file = event.target.files[0];
    if (!file) { return; }
    if (confirm("Restoring will overwrite all existing data. Are you sure you want to continue?")) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const restoredData = JSON.parse(e.target.result);
                orders = restoredData.orders || [];
                customerData = restoredData.customerData || {};
                reminders = restoredData.reminders || [];
                expenses = restoredData.expenses || [];
                investments = restoredData.investments || [];
                workerProduction = restoredData.workerProduction || [];
                napBookData = restoredData.napBookData || [];
                alertSettings = restoredData.alertSettings || {};
                alterations = restoredData.alterations || [];
                marketItems = restoredData.marketItems || [];
                saveAll();
                showToast('Data restored successfully!');
                tabs[activeTab](); // Re-render the active tab
            } catch (error) {
                showToast('Failed to restore data. Invalid file.');
                console.error("Restore failed:", error);
            }
        };
        reader.readAsText(file);
    }
}

// Settings
function renderSettings() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Settings</h2>
        <div class="table-wrap p-4 space-y-4">
            <h3 class="text-xl font-semibold mb-3">App Preferences</h3>
            <div>
                <label class="block text-sm font-medium text-gray-700">Theme</label>
                <select id="theme-selector" class="form-select mt-1">
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                </select>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Font Size</label>
                <select id="font-size-selector" class="form-select mt-1">
                    <option value="sm">Small</option>
                    <option value="base">Normal</option>
                    <option value="lg">Large</option>
                </select>
            </div>
        </div>
    `;
    const themeSelector = document.getElementById('theme-selector');
    const fontSizeSelector = document.getElementById('font-size-selector');

    // Set current values from body classes
    if (document.body.classList.contains('theme-dark')) {
        themeSelector.value = 'dark';
    }
    if (document.body.classList.contains('text-sm')) {
        fontSizeSelector.value = 'sm';
    } else if (document.body.classList.contains('text-lg')) {
        fontSizeSelector.value = 'lg';
    } else {
        fontSizeSelector.value = 'base';
    }

    // Add event listeners to apply changes and save
    themeSelector.addEventListener('change', (e) => {
        if (e.target.value === 'dark') {
            document.body.classList.add('theme-dark');
        } else {
            document.body.classList.remove('theme-dark');
        }
        saveAll();
    });

    fontSizeSelector.addEventListener('change', (e) => {
        document.body.classList.remove('text-sm', 'text-base', 'text-lg');
        if (e.target.value === 'sm') {
            document.body.classList.add('text-sm');
        } else if (e.target.value === 'lg') {
            document.body.classList.add('text-lg');
        } else {
            document.body.classList.add('text-base');
        }
        saveAll();
    });
}


// Tab switching logic
const tabs = {
    'dashboard': renderDashboard,
    'orders': renderOrdersTable,
    'new-order': renderNewOrderForm,
    'alterations': renderAlterationsForm,
    'payments': renderPayments,
    'reminders': renderReminders,
    'alerts': renderAlerts,
    'ai-suggestions': renderAISuggestions,
    'customer-profiles': renderCustomerProfiles,
    'nap-book': renderNapBook,
    'worker-manager': renderWorkerManager,
    'market-estimator': renderMarketEstimator,
    'backup-restore': renderBackupRestore,
    'settings': renderSettings
};

let activeTab = 'dashboard';

document.getElementById('nav-header').addEventListener('click', (event) => {
    const tab = event.target.closest('.nav-tab');
    if (tab) {
        const tabId = tab.dataset.tab;
        if (tabId && tabs[tabId]) {
            document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tabId;
            tabs[activeTab]();
        }
    }
});

function navigateToTab(tabId) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.nav-tab[data-tab="${tabId}"]`).classList.add('active');
    activeTab = tabId;
    tabs[activeTab]();
}

document.addEventListener('DOMContentLoaded', () => {
    loadAll();
    tabs[activeTab]();
});