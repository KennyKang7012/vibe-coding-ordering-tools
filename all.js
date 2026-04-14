/**
 * 公司內部點餐工具 - Core Logic (all.js)
 * 整合 Google Identity Services (GSI) 與 Google Sheets API v4
 */

// --- 配置區 (請在此填入您的資訊) ---
const CONFIG = {
    CLIENT_ID: '238928220153-msios159sn9l5dopk5mj414g1lrliap6.apps.googleusercontent.com',
    API_KEY: 'AIzaSyDhLXkZAjpP0OmPFEeN_eoU-E1V6Wgh_vc',
    SPREADSHEET_ID: '1SwE84CCy17yswI2ItDiRBy4L-fzU0eYfaksyOnAFTf8',
    SCOPES: 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email',
};

// --- 全域變數 ---
let accessToken = localStorage.getItem('ordering_tool_token') || null;
let currentUser = JSON.parse(localStorage.getItem('ordering_tool_user')) || {
    email: '',
    name: '',
    role: '一般成員'
};
let allMenuData = [];
let todayRestaurants = [];
let todayOrders = [];
let isInitialCheckDone = false;
let lastView = localStorage.getItem('ordering_tool_view') || 'order-view';

// --- 初始化 Google API ---
function initGapi() {
    gapi.load('client', async () => {
        await gapi.client.init({
            apiKey: CONFIG.API_KEY,
            discoveryDocs: ['https://sheets.googleapis.com/$discovery/rest?version=v4'],
        });
        console.log('GAPI client initialized');
    });
}

function initGsi() {
    const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CONFIG.CLIENT_ID,
        scope: CONFIG.SCOPES,
        callback: async (response) => {
            if (response.error !== undefined) {
                throw (response);
            }
            accessToken = response.access_token;
            localStorage.setItem('ordering_tool_token', accessToken);
            gapi.client.setToken(response);
            await handleSignInSuccess();
        },
    });

    // 綁定登入按鈕
    const loginBtn = document.getElementById('google-login-btn');
    if (loginBtn) {
        loginBtn.onclick = () => {
            console.log('觸發授權請求...');
            tokenClient.requestAccessToken();
        };
    }
}

// --- 身份驗證與初始化流程 ---
async function handleSignInSuccess(isAuto = false) {
    console.log(`--- 開始登入後的初始化流程 (${isAuto ? '自動' : '手動'}) ---`);
    showScreen('loading-screen');
    updateLoadingText('正在獲取使用者資訊...');

    try {
        // 1. 取得登入者的 Email
        console.log('正在從 Google 取得 UserInfo...');
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
        }).then(res => res.json());

        console.log('取得使用者 Email:', userInfo.email);
        const userEmail = userInfo.email;
        currentUser.email = userEmail;
        currentUser.name = userInfo.name || userEmail.split('@')[0];

        // 2. 比對 Users 工作表
        updateLoadingText('正在驗證使用者權限...');
        console.log('正在讀取 Users 工作表...');
        const usersData = await getSheetData('Users!A2:C'); 
        console.log('Users 表資料量:', usersData.length);

        const userRecord = usersData.find(row => row[1] && row[1].toLowerCase() === userEmail.toLowerCase());
        if (!userRecord) {
            console.error('Email 不在授權名單內:', userEmail);
            showError(`您 (${userEmail}) 未獲授權使用此系統，請聯繫管理員。`);
            return;
        }

        currentUser.role = userRecord[2] || '一般成員';
        console.log('使用者權限確定:', currentUser.role);

        // 儲存至本地快取
        localStorage.setItem('ordering_tool_user', JSON.stringify(currentUser));

        // 3. 讀取必要資料 (Menu, TodayConfig)
        updateLoadingText('正在載入菜單配置...');
        console.log('正在讀取 Menu與 TodayConfig...');
        
        const [menuData, configData] = await Promise.all([
            getSheetData('Menu!A2:D'),
            getSheetData('TodayConfig!A2:A')
        ]);
        
        allMenuData = menuData;
        todayRestaurants = configData.map(row => row[0]);
        console.log('菜單讀取成功，今日開放餐廳數量:', todayRestaurants.length);

        // 4. 準備介面
        updateLoadingText('準備進入系統...');
        await setupUI(); // 變成 async
        
        console.log('切換至主視窗 (main-screen)');
        showScreen('main-screen');
        // 切換至上次停留的視圖
        switchView(lastView);
        showToast(`歡迎回來，${currentUser.name}！`);
    } catch (err) {
        console.error('!!! 登入初始化流程發生崩潰 !!!', err);
        
        // 只有在「手動登入」失敗時才顯示詳細錯誤訊息
        // 如果是「自動登入」失敗，通常是因為憑證過期，我們安靜地回到登入頁即可
        if (isAuto) {
            console.log('自動登入失敗，可能憑證已過期。清空快取並留在登入頁面。');
            localStorage.removeItem('ordering_tool_token');
            localStorage.removeItem('ordering_tool_user');
            accessToken = null;
            showScreen('login-screen');
            return;
        }

        let errorMsg = '登入流程發生錯誤，請重新整理。';
        
        // 判斷是否為權限錯誤 (403)
        if (err.status === 403 || (err.result && err.result.error && err.result.error.code === 403)) {
            errorMsg = '❌ 權限不足 (403)：請確保試算表已共用給此帳號，或確認 Google Sheets API 已啟用。';
        } else if (err.status === 401) {
            // Token 過期或無效
            localStorage.removeItem('ordering_tool_token');
            errorMsg = '🔐 登入已過期，請重新登入。';
        }
        
        showError(errorMsg);
    }
}

// --- 資料存取 (Google Sheets API - 使用 Fetch 以提高穩定性) ---
async function getSheetData(range) {
    console.log(`[Sheets API] 讀取範圍: ${range}`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}/values/${range}`;
    
    try {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        if (!response.ok) {
            const errBody = await response.json();
            throw errBody;
        }
        
        const data = await response.json();
        console.log(`[Sheets API] 讀取完成: ${range}`);
        return data.values || [];
    } catch (err) {
        console.error(`[Sheets API] 讀取失敗: ${range}`, err);
        throw err; 
    }
}

async function appendSheetRows(range, arrayOfValues) {
    console.log(`[Sheets API] 批量寫入資料至: ${range}`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}/values/${range}:append?valueInputOption=USER_ENTERED`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ values: arrayOfValues })
    });
    
    if (!response.ok) throw await response.json();
    return await response.json();
}

async function updateSheetValues(range, values) {
    console.log(`[Sheets API] 更新資料於: ${range}`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}/values/${range}?valueInputOption=USER_ENTERED`;
    
    const response = await fetch(url, {
        method: 'PUT',
        headers: { 
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ values: values })
    });
    
    if (!response.ok) throw await response.json();
    return await response.json();
}

async function clearSheetData(range) {
    console.log(`[Sheets API] 清空資料: ${range}`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}/values/${range}:clear`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    
    if (!response.ok) throw await response.json();
    return await response.json();
}

// --- UI 渲染邏輯 ---
async function setupUI() {
    console.log('正在初始化介面 (setupUI)...');
    // 渲染個人資訊
    document.getElementById('user-name').textContent = currentUser.name;
    document.getElementById('user-role').textContent = currentUser.role;
    document.getElementById('today-date').textContent = new Date().toLocaleDateString();

    // 如果是管理員，顯示管理分頁
    if (currentUser.role === '管理員') {
        document.getElementById('admin-nav-btn').classList.remove('hidden');
        renderAdminRestaurantList();
        // 初始化新增餐廳表單
        initNewRestaurantForm();
    }

    // 渲染菜單
    renderMenu();
    // 載入當前訂單
    await refreshOrders();
    console.log('介面初始化完成。');
}

function switchView(viewId) {
    lastView = viewId;
    localStorage.setItem('ordering_tool_view', viewId);
    
    document.querySelectorAll('.nav-item').forEach(b => {
        b.classList.toggle('active', b.dataset.target === viewId);
    });
    document.querySelectorAll('.view').forEach(v => {
        v.classList.toggle('active', v.id === viewId);
    });
}

function renderMenu() {
    const container = document.getElementById('menu-container');
    container.innerHTML = '';

    // 過濾出屬於今日開放餐廳的餐點
    const filteredMenu = allMenuData.filter(item => todayRestaurants.includes(item[0]));

    if (filteredMenu.length === 0) {
        container.innerHTML = '<div class="empty-state">目前尚未開放任何餐廳，請聯繫管理員。</div>';
        return;
    }

    filteredMenu.forEach((item, index) => {
        const [restaurant, name, price, category] = item;
        const card = document.createElement('div');
        card.className = 'menu-card glass-card';
        card.innerHTML = `
            <div class="menu-info">
                <span class="menu-tag">${restaurant} · ${category}</span>
                <h4 class="menu-title">${name}</h4>
                <p class="menu-price">$${price}</p>
                <input type="text" class="menu-note" placeholder="備註 (如：不加蔥、去冰...)" id="note-${index}">
            </div>
            <button class="btn btn-primary order-item-btn" data-index="${index}">點餐</button>
        `;

        // 綁定點餐事件
        card.querySelector('.order-item-btn').onclick = () => {
            const note = document.getElementById(`note-${index}`).value;
            submitOrder(restaurant, name, price, note);
        };

        container.appendChild(card);
    });
}

async function submitOrder(restaurant, name, price, note) {
    const time = new Date().toLocaleString();
    const orderData = [time, currentUser.email, restaurant, name, price, note];

    try {
        await appendSheetRows('Orders!A:F', [orderData]);
        showToast(`✅ ${name} 點餐成功！`);
        refreshOrders();
    } catch (err) {
        showToast('❌ 點餐失敗，請稍後再試。');
    }
}

async function refreshOrders() {
    const orders = await getSheetData('Orders!A2:F');
    todayOrders = orders;
    renderStatusView();
}

function renderStatusView() {
    const container = document.getElementById('order-list-content');
    container.innerHTML = '';

    if (todayOrders.length === 0) {
        container.innerHTML = '<p class="empty-state">目前還沒有人點餐唷！</p>';
        return;
    }

    todayOrders.forEach(order => {
        const [time, email, restaurant, item, price, note] = order;
        const row = document.createElement('div');
        row.className = 'order-row';
        row.innerHTML = `
            <div class="order-main-info">
                <span class="order-item-name">${item} (${restaurant})</span>
                <span class="order-user-email">${email}</span>
                ${note ? `<span class="order-note">備註：${note}</span>` : ''}
            </div>
            <div class="order-price">$${price}</div>
        `;
        container.appendChild(row);
    });
}
function renderAdminRestaurantList() {
    const list = document.getElementById('admin-restaurant-list');
    list.innerHTML = '';

    // 從 Menu 提取所有唯一的餐廳名稱
    const uniqueRestaurants = [...new Set(allMenuData.map(item => item[0]))];

    uniqueRestaurants.forEach(res => {
        const label = document.createElement('label');
        const isChecked = todayRestaurants.includes(res);
        label.className = `checkbox-item ${isChecked ? 'checked' : ''}`;
        label.innerHTML = `
            <input type="checkbox" value="${res}" ${isChecked ? 'checked' : ''}>
            ${res}
        `;

        label.querySelector('input').onchange = (e) => {
            label.classList.toggle('checked', e.target.checked);
        };

        list.appendChild(label);
    });
}

function initNewRestaurantForm() {
    const list = document.getElementById('new-menu-items-list');
    list.innerHTML = '';
    
    // 檢查是否有草稿
    const draft = JSON.parse(localStorage.getItem('ordering_tool_draft'));
    if (draft) {
        document.getElementById('new-res-name').value = draft.resName || '';
        if (draft.items && draft.items.length > 0) {
            draft.items.forEach(item => addMenuItemRow(item));
        } else {
            addMenuItemRow();
        }
    } else {
        addMenuItemRow();
    }
    
    document.getElementById('new-res-name').oninput = saveDraft;
    document.getElementById('add-item-row-btn').onclick = () => {
        addMenuItemRow();
        saveDraft();
    };
    document.getElementById('save-new-res-btn').onclick = saveNewRestaurant;
}

function addMenuItemRow(itemData = { name: '', price: '', cat: '' }) {
    const container = document.getElementById('new-menu-items-list');
    const row = document.createElement('div');
    row.className = 'menu-item-row';
    row.innerHTML = `
        <input type="text" placeholder="品名" class="item-name" value="${itemData.name}">
        <input type="number" placeholder="單價" class="item-price" value="${itemData.price}">
        <input type="text" placeholder="分類" class="item-cat" value="${itemData.cat}">
        <button class="remove-row-btn">×</button>
    `;
    
    // 綁定輸入即暫存
    row.querySelectorAll('input').forEach(input => {
        input.oninput = saveDraft;
    });

    row.querySelector('.remove-row-btn').onclick = () => {
        if (container.children.length > 1) {
            row.remove();
            saveDraft();
        } else {
            showToast('至少需要一個品項唷！');
        }
    };
    
    container.appendChild(row);
}

function saveDraft() {
    const resName = document.getElementById('new-res-name').value;
    const items = [];
    document.querySelectorAll('.menu-item-row').forEach(row => {
        items.push({
            name: row.querySelector('.item-name').value,
            price: row.querySelector('.item-price').value,
            cat: row.querySelector('.item-cat').value
        });
    });
    localStorage.setItem('ordering_tool_draft', JSON.stringify({ resName, items }));
}

async function saveNewRestaurant() {
    const resName = document.getElementById('new-res-name').value.trim();
    if (!resName) {
        showToast('請輸入餐廳名稱！');
        return;
    }

    const rows = document.querySelectorAll('.menu-item-row');
    const menuDataBatch = [];
    let isValid = true;

    rows.forEach(row => {
        const name = row.querySelector('.item-name').value.trim();
        const price = row.querySelector('.item-price').value.trim();
        const cat = row.querySelector('.item-cat').value.trim();

        if (!name || !price || !cat) {
            isValid = false;
            return;
        }
        // 格式: [餐廳名稱, 品名, 單價, 分類]
        menuDataBatch.push([resName, name, price, cat]);
    });

    if (!isValid || menuDataBatch.length === 0) {
        showToast('請完整填寫所有餐點資訊！');
        return;
    }

    try {
        showToast('正在同步至試算表...');
        await appendSheetRows('Menu!A:D', menuDataBatch);
        
        // 更新本地資料
        allMenuData.push(...menuDataBatch);
        
        // 清除草稿與重置表單
        localStorage.removeItem('ordering_tool_draft');
        document.getElementById('new-res-name').value = '';
        initNewRestaurantForm();
        
        // 重新渲染管理清單與菜單
        renderAdminRestaurantList();
        renderMenu();
        
        showToast(`✅ ${resName} 已成功新增！`);
    } catch (err) {
        console.error(err);
        showToast('儲存失敗，請檢查權限或網路。');
    }
}

// --- 事件綁定 ---

// 導覽切換
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.onclick = () => {
        switchView(btn.dataset.target);
    };
});

// 管理員：更新配置
document.getElementById('save-config-btn').onclick = async () => {
    const selected = Array.from(document.querySelectorAll('#admin-restaurant-list input:checked')).map(i => [i.value]);

    try {
        showToast('正在更新配置...');
        // 先移除舊的 (清空 A2:A100 之類的)
        await clearSheetData('TodayConfig!A2:A100');
        if (selected.length > 0) {
            await updateSheetValues('TodayConfig!A2', selected);
        }
        todayRestaurants = selected.map(s => s[0]);
        renderMenu();
        showToast('更新成功！');
    } catch (err) {
        showToast('更新失敗，請檢查權限。');
    }
};

// 管理員：清空今天點餐
document.getElementById('clear-orders-btn').onclick = () => {
    showConfirmModal('確定要清空嗎？', '這將會刪除 Orders 表中除了標題列以外的所有資料。', async () => {
        try {
            await clearSheetData('Orders!A2:F1000');
            todayOrders = [];
            renderStatusView();
            showToast('今日點餐已清空');
        } catch (err) {
            showToast('清空失敗');
        }
    });
};

// 一鍵複製 (LINE 格式)
document.getElementById('copy-orders-btn').onclick = () => {
    if (todayOrders.length === 0) {
        showToast('目前沒有訂單可複製');
        return;
    }

    let text = `📅 ${new Date().toLocaleDateString()} 訂單統計\n`;
    text += `--------------------------\n`;

    // 按餐廳分類統計
    const summary = {};
    todayOrders.forEach(order => {
        const [, , restaurant, item, price, note] = order;
        const key = `${restaurant} - ${item}`;
        if (!summary[key]) summary[key] = { count: 0, price: price, notes: [] };
        summary[key].count++;
        if (note) summary[key].notes.push(note);
    });

    let total = 0;
    for (const [key, info] of Object.entries(summary)) {
        text += `▫️ ${key} x ${info.count}\n`;
        if (info.notes.length > 0) {
            text += `   (備註: ${info.notes.join(', ')})\n`;
        }
        total += info.count * parseInt(info.price);
    }

    text += `--------------------------\n`;
    text += `💰 總計金額: $${total}`;

    navigator.clipboard.writeText(text).then(() => {
        showToast('已複製到剪貼簿！');
    });
};

// 登出
document.getElementById('logout-btn').onclick = () => {
    console.log('執行登出，清除本地快取...');
    localStorage.removeItem('ordering_tool_token');
    localStorage.removeItem('ordering_tool_user');
    location.reload(); 
};

// --- 工具副程式 ---
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function updateLoadingText(text) {
    document.getElementById('loading-text').textContent = text;
}

function showError(msg) {
    showScreen('login-screen');
    const errEl = document.getElementById('login-error');
    errEl.textContent = msg;
    errEl.classList.remove('hidden');
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function showConfirmModal(title, body, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').textContent = body;
    modal.classList.remove('hidden');

    document.getElementById('modal-cancel').onclick = () => modal.classList.add('hidden');
    document.getElementById('modal-confirm').onclick = () => {
        modal.classList.add('hidden');
        onConfirm();
    };
}

// --- 啟動初始化 ---
window.onload = async () => {
    console.log('頁面載入，啟動初始化...');
    initGapi();
    initGsi();

    // 如果已經有 accessToken，嘗試直接初始化介面
    if (accessToken && !isInitialCheckDone) {
        console.log('偵測到現有憑證，嘗試自動登入...');
        isInitialCheckDone = true;
        // 稍等 GAPI 初始化
        setTimeout(async () => {
            if (gapi.client && gapi.client.sheets) {
                // 套用現有憑證
                await handleSignInSuccess(true); // 傳入 true 標記為自動登入
            } else {
                // 如果 GAPI 還沒好，稍後再試一次
                setTimeout(() => handleSignInSuccess(true), 1000);
            }
        }, 500);
    } else if (!accessToken) {
        // 沒有憑證，直接顯示登入畫面
        showScreen('login-screen');
    }
};
