let allCustomers = [];

function initOrderCreate(initialPage) {
    paginationSearch(null, document.getElementById("formSearch"), initialPage);
    showCart();
    loadTopCustomers();

    const modalEl = document.getElementById('customerSearchModal');

    modalEl.addEventListener('show.bs.modal', function () {
        modalEl.removeAttribute('inert');
    });

    modalEl.addEventListener('hidden.bs.modal', function () {
        modalEl.setAttribute('inert', '');
        const inp = document.getElementById('customerSearchInput');
        if (inp) inp.focus();
    });

    modalEl.setAttribute('inert', '');

    document.addEventListener('click', function (e) {
        const sug = document.getElementById('customerSuggestions');
        if (sug && !sug.contains(e.target) && e.target.id !== 'modalCustomerName')
            sug.style.display = 'none';

        const sugMain = document.getElementById('customerSuggestionsMain');
        if (sugMain && !sugMain.contains(e.target) && e.target.id !== 'customerSearchInput')
            sugMain.style.display = 'none';
    });
}

function showCart() {
    fetch('/Order/ShowCart')
        .then(r => r.text())
        .then(html => { document.getElementById('cart').innerHTML = html; })
        .catch(err => console.error('ShowCart error:', err));
}

function addCartItem(event, form) {
    event.preventDefault();
    fetch('/Order/AddCartItem', { method: 'POST', body: new FormData(form) })
        .then(r => r.json())
        .then(result => {
            if (result.code === 1) showCart();
            else alert(result.message);
        });
}

function deleteCartItem(productId) {
    fetch('/Order/DeleteCartItem?productId=' + productId, { method: 'POST' })
        .then(() => showCart());
}

function clearCart() {
    fetch('/Order/ClearCart', { method: 'POST' })
        .then(() => showCart());
}

function updateCartItem(form) {
    fetch('/Order/UpdateCartItem', { method: 'POST', body: new FormData(form) })
        .then(r => r.json())
        .then(result => {
            if (result.code !== 1) { alert(result.message); return; }
            const modalEl = document.getElementById('dialogModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
            showCart();
        });
}

function createOrder(event, form) {
    event.preventDefault();
    fetch('/Order/CreateOrder', { method: 'POST', body: new FormData(form) })
        .then(r => r.json())
        .then(result => {
            if (result.code === 0) { alert(result.message); return; }
            window.location.href = '/Order/Detail/' + result.code;
        })
        .catch(() => { alert('Không thể tạo đơn hàng'); });
}

function loadTopCustomers() {
    fetch('/Order/SearchCustomers?q=')
        .then(r => r.json())
        .then(data => { allCustomers = data; })
        .catch(err => console.error('LoadCustomers error:', err));
}

function openCustomerSearchModal() {
    document.getElementById('modalCustomerName').value = '';
    document.getElementById('modalContactName').value = '';
    document.getElementById('modalPhone').value = '';
    document.getElementById('modalEmail').value = '';
    document.getElementById('modalProvince').value = '';
    document.getElementById('modalAddress').value = '';
    document.getElementById('modalSelectedCustomerID').value = '0';
    document.getElementById('customerSuggestions').style.display = 'none';
    document.getElementById('modalCustomerError').style.display = 'none';
    clearModalValidation();

    const modal = new bootstrap.Modal(document.getElementById('customerSearchModal'), {
        backdrop: 'static', keyboard: false
    });
    modal.show();
}

function onModalCustomerNameInput(value) {
    document.getElementById('modalSelectedCustomerID').value = '0';
    const suggestionsDiv = document.getElementById('customerSuggestions');

    if (!value || value.length < 1) { suggestionsDiv.style.display = 'none'; return; }

    const filtered = allCustomers.filter(function (c) {
        return c.customerName.toLowerCase().includes(value.toLowerCase()) ||
            (c.phone && c.phone.includes(value)) ||
            (c.email && c.email.toLowerCase().includes(value.toLowerCase()));
    }).slice(0, 20);

    if (!filtered.length) { suggestionsDiv.style.display = 'none'; return; }

    suggestionsDiv.innerHTML = '';
    filtered.forEach(function (c) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'list-group-item list-group-item-action py-1';
        item.innerHTML = '<strong>' + c.customerName + '</strong>' +
            (c.phone ? ' — ' + c.phone : '') +
            (c.email ? ' | ' + c.email : '');
        item.onclick = function () { selectCustomerInModal(c); };
        suggestionsDiv.appendChild(item);
    });
    suggestionsDiv.style.display = '';
}

function selectCustomerInModal(customer) {
    document.getElementById('modalSelectedCustomerID').value = customer.customerID;
    document.getElementById('modalCustomerName').value = customer.customerName;
    document.getElementById('modalContactName').value = customer.contactName || '';
    document.getElementById('modalPhone').value = customer.phone || '';
    document.getElementById('modalEmail').value = customer.email || '';
    document.getElementById('modalProvince').value = customer.province || '';
    document.getElementById('modalAddress').value = customer.address || '';
    document.getElementById('customerSuggestions').style.display = 'none';
    clearModalValidation();
}

async function confirmSelectCustomer() {
    clearModalValidation();
    const selectedID = parseInt(document.getElementById('modalSelectedCustomerID').value);
    const customerName = document.getElementById('modalCustomerName').value.trim();
    const contactName = document.getElementById('modalContactName').value.trim();
    const phone = document.getElementById('modalPhone').value.trim();
    const email = document.getElementById('modalEmail').value.trim();
    const province = document.getElementById('modalProvince').value;
    const address = document.getElementById('modalAddress').value.trim();

    if (selectedID > 0) {
        applySelectedCustomer(selectedID, customerName);
        return;
    }

    let valid = true;
    if (!customerName) { document.getElementById('modalCustomerName').classList.add('is-invalid'); valid = false; }
    if (!email) { document.getElementById('modalEmail').classList.add('is-invalid'); document.getElementById('errModalEmail').textContent = 'Vui lòng nhập email.'; valid = false; }
    if (!province) { document.getElementById('modalProvince').classList.add('is-invalid'); valid = false; }
    if (!valid) return;

    const formData = new FormData();
    formData.append('customerName', customerName);
    formData.append('contactName', contactName);
    formData.append('phone', phone);
    formData.append('email', email);
    formData.append('province', province);
    formData.append('address', address);

    try {
        const res = await fetch('/Order/CreateCustomerFromModal', { method: 'POST', body: formData });
        const result = await res.json();
        if (result.code !== 1) {
            document.getElementById('modalCustomerError').textContent = result.message;
            document.getElementById('modalCustomerError').style.display = '';
            return;
        }
        allCustomers.push(result.data);
        applySelectedCustomer(result.data.customerID, result.data.customerName);
    } catch {
        document.getElementById('modalCustomerError').textContent = 'Có lỗi xảy ra.';
        document.getElementById('modalCustomerError').style.display = '';
    }
}

function applySelectedCustomer(customerID, customerName) {
    document.getElementById('selectedCustomerID').value = customerID;
    document.getElementById('selectedCustomerName').textContent = customerName;
    document.getElementById('selectedCustomerInfo').style.display = '';

    const modalEl = document.getElementById('customerSearchModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
}

function clearModalValidation() {
    ['modalCustomerName', 'modalEmail', 'modalProvince'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('is-invalid');
    });
    const errEl = document.getElementById('modalCustomerError');
    if (errEl) errEl.style.display = 'none';
}

function onCustomerSearchInput(value) {
    document.getElementById('selectedCustomerID').value = '0';
    document.getElementById('selectedCustomerInfo').style.display = 'none';

    const sugDiv = document.getElementById('customerSuggestionsMain');
    if (!value || value.length < 1) { sugDiv.style.display = 'none'; return; }

    const filtered = allCustomers.filter(function (c) {
        return c.customerName.toLowerCase().includes(value.toLowerCase()) ||
            (c.phone && c.phone.includes(value)) ||
            (c.email && c.email.toLowerCase().includes(value.toLowerCase()));
    }).slice(0, 20);

    if (!filtered.length) { sugDiv.style.display = 'none'; return; }

    sugDiv.innerHTML = '';
    filtered.forEach(function (c) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'list-group-item list-group-item-action py-1';
        item.innerHTML = '<strong>' + c.customerName + '</strong>' +
            (c.phone ? ' — ' + c.phone : '') +
            (c.email ? ' | ' + c.email : '');
        item.onclick = function () { selectMainCustomer(c); };
        sugDiv.appendChild(item);
    });
    sugDiv.style.display = '';
}

function selectMainCustomer(customer) {
    document.getElementById('selectedCustomerID').value = customer.customerID;
    document.getElementById('customerSearchInput').value = customer.customerName;
    document.getElementById('selectedCustomerName').textContent =
        customer.customerName + (customer.phone ? ' — ' + customer.phone : '');
    document.getElementById('selectedCustomerInfo').style.display = '';
    document.getElementById('customerSuggestionsMain').style.display = 'none';
}

function clearSelectedCustomer() {
    document.getElementById('selectedCustomerID').value = '0';
    document.getElementById('customerSearchInput').value = '';
    document.getElementById('selectedCustomerInfo').style.display = 'none';
}