let ORDER_ID = 0;
let detailAllCustomers = [];
let allShippers = [];

function initOrderDetail(orderId) {
    ORDER_ID = orderId;

    loadOrderDetails();
    loadAllShippers();

    fetch('/Order/SearchCustomers?q=')
        .then(r => r.json())
        .then(data => { detailAllCustomers = data; })
        .catch(err => console.error(err));

    ['detailCustomerModal', 'shipperModal', 'deliveryAddressModal'].forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.setAttribute('inert', '');
        el.addEventListener('show.bs.modal', function () { el.removeAttribute('inert'); });
        el.addEventListener('hidden.bs.modal', function () { el.setAttribute('inert', ''); });
    });

    document.addEventListener('click', function (e) {
        const sug = document.getElementById('dcCustomerSuggestions');
        if (sug && !sug.contains(e.target) && e.target.id !== 'dcModalCustomerName')
            sug.style.display = 'none';
    });
}

function loadOrderDetails() {
    fetch('/Order/LoadOrderDetails?id=' + ORDER_ID)
        .then(res => res.text())
        .then(html => {
            document.getElementById('orderDetailsSection').innerHTML = html;
            document.querySelectorAll('#orderDetailsSection .open-modal').forEach(function (el) {
                el.addEventListener('click', function (e) { openModal(e, this); });
            });
        })
        .catch(function () {
            document.getElementById('orderDetailsSection').innerHTML =
                '<div class="text-danger p-3">Không tải được danh sách mặt hàng</div>';
        });
}

function loadAllShippers() {
    fetch('/Order/GetAllShippers')
        .then(r => r.json())
        .then(data => { allShippers = data; })
        .catch(err => console.error('LoadAllShippers error:', err));
}

function openDetailCustomerModal() {
    document.getElementById('dcModalCustomerName').value = '';
    document.getElementById('dcContactName').value = '';
    document.getElementById('dcPhone').value = '';
    document.getElementById('dcEmail').value = '';
    document.getElementById('dcProvince').value = '';
    document.getElementById('dcAddress').value = '';
    document.getElementById('dcSelectedCustomerID').value = '0';
    document.getElementById('dcCustomerSuggestions').style.display = 'none';
    document.getElementById('dcModalError').style.display = 'none';
    clearDcValidation();

    const modal = new bootstrap.Modal(document.getElementById('detailCustomerModal'), {
        backdrop: 'static', keyboard: false
    });
    modal.show();
}

function onDcCustomerNameInput(value) {
    document.getElementById('dcSelectedCustomerID').value = '0';
    const sugDiv = document.getElementById('dcCustomerSuggestions');
    if (!value) { sugDiv.style.display = 'none'; return; }

    const filtered = detailAllCustomers.filter(function (c) {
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
        item.onclick = function () { selectDcCustomer(c); };
        sugDiv.appendChild(item);
    });
    sugDiv.style.display = '';
}

function selectDcCustomer(customer) {
    document.getElementById('dcSelectedCustomerID').value = customer.customerID;
    document.getElementById('dcModalCustomerName').value = customer.customerName;
    document.getElementById('dcContactName').value = customer.contactName || '';
    document.getElementById('dcPhone').value = customer.phone || '';
    document.getElementById('dcEmail').value = customer.email || '';
    document.getElementById('dcProvince').value = customer.province || '';
    document.getElementById('dcAddress').value = customer.address || '';
    document.getElementById('dcCustomerSuggestions').style.display = 'none';
    clearDcValidation();
}

async function confirmDetailCustomer() {
    clearDcValidation();
    const selectedID = parseInt(document.getElementById('dcSelectedCustomerID').value);
    const customerName = document.getElementById('dcModalCustomerName').value.trim();
    const contactName = document.getElementById('dcContactName').value.trim();
    const phone = document.getElementById('dcPhone').value.trim();
    const email = document.getElementById('dcEmail').value.trim();
    const province = document.getElementById('dcProvince').value;
    const address = document.getElementById('dcAddress').value.trim();

    if (selectedID > 0) {
        await updateOrderCustomer(selectedID, customerName);
        return;
    }

    let valid = true;
    if (!customerName) { document.getElementById('dcModalCustomerName').classList.add('is-invalid'); valid = false; }
    if (!email) { document.getElementById('dcEmail').classList.add('is-invalid'); document.getElementById('errDcEmail').textContent = 'Vui lòng nhập email.'; valid = false; }
    if (!province) { document.getElementById('dcProvince').classList.add('is-invalid'); valid = false; }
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
            document.getElementById('dcModalError').textContent = result.message;
            document.getElementById('dcModalError').style.display = '';
            return;
        }
        detailAllCustomers.push(result.data);
        await updateOrderCustomer(result.data.customerID, result.data.customerName);
    } catch {
        document.getElementById('dcModalError').textContent = 'Có lỗi xảy ra.';
        document.getElementById('dcModalError').style.display = '';
    }
}

async function updateOrderCustomer(customerID, customerName) {
    const formData = new FormData();
    formData.append('orderID', ORDER_ID);
    formData.append('customerID', customerID);

    const res = await fetch('/Order/UpdateOrderCustomer', { method: 'POST', body: formData });
    const result = await res.json();
    if (result.code !== 1) { alert(result.message); return; }

    const modalEl = document.getElementById('detailCustomerModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    window.location.reload();
}

function clearDcValidation() {
    ['dcModalCustomerName', 'dcEmail', 'dcProvince'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('is-invalid');
    });
    const errEl = document.getElementById('dcModalError');
    if (errEl) errEl.style.display = 'none';
}

function openShipperModal() {
    document.getElementById('newShipperName').value = '';
    document.getElementById('newShipperPhone').value = '';
    document.getElementById('newShipperPhoneGroup').style.display = 'none';
    document.getElementById('selectedShipperID').value = '0';
    document.getElementById('shipperModalError').style.display = 'none';
    document.getElementById('newShipperName').classList.remove('is-invalid');

    const sel = document.getElementById('shipperDropdown');
    while (sel.options.length > 1) sel.remove(1);

    const modal = new bootstrap.Modal(document.getElementById('shipperModal'), {
        backdrop: 'static', keyboard: false
    });
    modal.show();

    fetch('/Order/GetAllShippers')
        .then(r => r.json())
        .then(function (data) {
            allShippers = data;
            data.forEach(function (s) {
                const opt = document.createElement('option');
                opt.value = s.shipperID;
                opt.text = s.shipperName + (s.phone ? ' - ' + s.phone : '');
                sel.appendChild(opt);
            });
            const currentName = document.getElementById('displayShipperName').textContent.trim();
            if (currentName && currentName !== 'Chưa có') {
                const found = data.find(function (s) { return s.shipperName === currentName; });
                if (found) {
                    sel.value = found.shipperID;
                    document.getElementById('selectedShipperID').value = found.shipperID;
                }
            }
        });
}

function onShipperDropdownChange(sel) {
    const id = parseInt(sel.value);
    document.getElementById('selectedShipperID').value = id;
    if (id > 0) {
        document.getElementById('newShipperName').value = '';
        document.getElementById('newShipperPhoneGroup').style.display = 'none';
    }
}

function onNewShipperNameInput() {
    document.getElementById('shipperDropdown').value = '0';
    document.getElementById('selectedShipperID').value = '0';
    const val = document.getElementById('newShipperName').value.trim();
    document.getElementById('newShipperPhoneGroup').style.display = val ? '' : 'none';
}

async function confirmShipperSelection() {
    document.getElementById('shipperModalError').style.display = 'none';
    document.getElementById('newShipperName').classList.remove('is-invalid');

    const selectedID = parseInt(document.getElementById('selectedShipperID').value);
    const newName = document.getElementById('newShipperName').value.trim();
    const newPhone = document.getElementById('newShipperPhone').value.trim();

    let shipperID = selectedID, shipperName = '', shipperPhone = '';

    if (selectedID > 0) {
        const s = allShippers.find(function (x) { return x.shipperID === selectedID; });
        shipperName = s ? s.shipperName : '';
        shipperPhone = s ? (s.phone || '') : '';
    } else if (newName) {
        const formData = new FormData();
        formData.append('shipperName', newName);
        formData.append('phone', newPhone);
        try {
            const res = await fetch('/Order/CreateShipperFromModal', { method: 'POST', body: formData });
            const result = await res.json();
            if (result.code !== 1) {
                document.getElementById('shipperModalError').textContent = result.message;
                document.getElementById('shipperModalError').style.display = '';
                return;
            }
            shipperID = result.data.shipperID;
            shipperName = result.data.shipperName;
            shipperPhone = result.data.phone || '';
            allShippers.push(result.data);
        } catch {
            document.getElementById('shipperModalError').textContent = 'Có lỗi xảy ra.';
            document.getElementById('shipperModalError').style.display = '';
            return;
        }
    } else {
        document.getElementById('newShipperName').classList.add('is-invalid');
        return;
    }

    const currentProvince = document.getElementById('displayDeliveryProvince').textContent.trim();
    const currentAddress = document.getElementById('displayDeliveryAddress').textContent.trim();
    await saveShipperDelivery(
        shipperID,
        currentProvince === 'Chưa có' ? '' : currentProvince,
        currentAddress === 'Chưa có' ? '' : currentAddress,
        shipperName, shipperPhone
    );
}

function openDeliveryAddressModal() {
    document.getElementById('daModalError').style.display = 'none';
    ['daProvince', 'daAddress'].forEach(function (id) {
        document.getElementById(id).classList.remove('is-invalid');
    });
    const modal = new bootstrap.Modal(document.getElementById('deliveryAddressModal'), {
        backdrop: 'static', keyboard: false
    });
    modal.show();
}

async function confirmDeliveryAddress() {
    document.getElementById('daModalError').style.display = 'none';
    const province = document.getElementById('daProvince').value;
    const address = document.getElementById('daAddress').value.trim();

    let valid = true;
    if (!province) { document.getElementById('daProvince').classList.add('is-invalid'); valid = false; }
    if (!address) { document.getElementById('daAddress').classList.add('is-invalid'); valid = false; }
    if (!valid) return;

    const currentShipperName = document.getElementById('displayShipperName').textContent.trim();
    const currentShipperPhone = document.getElementById('displayShipperPhone').textContent.trim();

    let shipperID = 0;
    if (currentShipperName && currentShipperName !== 'Chưa có' && allShippers.length) {
        const found = allShippers.find(function (s) { return s.shipperName === currentShipperName; });
        if (found) shipperID = found.shipperID;
    }

    await saveShipperDelivery(
        shipperID, province, address,
        currentShipperName === 'Chưa có' ? '' : currentShipperName,
        currentShipperPhone
    );
}

async function saveShipperDelivery(shipperID, province, address, shipperName, shipperPhone) {
    const formData = new FormData();
    formData.append('orderID', ORDER_ID);
    formData.append('shipperID', shipperID);
    formData.append('deliveryProvince', province);
    formData.append('deliveryAddress', address);

    try {
        const res = await fetch('/Order/UpdateOrderShipperDelivery', { method: 'POST', body: formData });
        const result = await res.json();
        if (result.code !== 1) { alert(result.message); return; }

        ['shipperModal', 'deliveryAddressModal'].forEach(function (id) {
            const el = document.getElementById(id);
            if (el) { const m = bootstrap.Modal.getInstance(el); if (m) m.hide(); }
        });

        document.getElementById('displayShipperName').textContent = shipperName || 'Chưa có';
        document.getElementById('displayShipperPhone').textContent = shipperPhone || '';
        document.getElementById('displayDeliveryProvince').textContent = province || 'Chưa có';
        document.getElementById('displayDeliveryAddress').textContent = address || 'Chưa có';

        window.location.reload();
    } catch {
        alert('Có lỗi xảy ra.');
    }
}

async function confirmShipping(orderID) {
    const shipperName = document.getElementById('displayShipperName').textContent.trim();
    const province = document.getElementById('displayDeliveryProvince').textContent.trim();
    const address = document.getElementById('displayDeliveryAddress').textContent.trim();
    const customerBody = document.getElementById('customerInfoBody');
    const hasCustomer = customerBody && !customerBody.querySelector('.fst-italic');

    if (!hasCustomer) { alert('Phải chọn khách hàng trước khi chuyển giao hàng!'); return; }
    if (!shipperName || shipperName === 'Chưa có') { alert('Phải chọn người giao hàng trước khi chuyển giao hàng!'); return; }
    if (!province || province === 'Chưa có') { alert('Phải nhập Tỉnh/Thành giao hàng trước khi chuyển giao hàng!'); return; }
    if (!address || address === 'Chưa có') { alert('Phải nhập địa chỉ giao hàng trước khi chuyển giao hàng!'); return; }

    openModal(null, { getAttribute: function () { return '/Order/Shipping/' + orderID; } });
}