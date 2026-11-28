// --- ui.js - Manipulação de Tela (Visual e Modais) ---

function switchTab(tabId) {
    const tabs = ["pdv", "gerente", "historico", "config"];
    
    tabs.forEach(t => {
        const tabEl = document.getElementById(`tab-${t}`);
        const sectionEl = document.getElementById(`section-${t}`);
        if(tabEl && sectionEl) {
            tabEl.classList.remove("text-blue-600", "border-blue-600", "font-bold");
            sectionEl.classList.add("hidden");
        }
    });
    
    const activeTab = document.getElementById(`tab-${tabId}`);
    const activeSection = document.getElementById(`section-${tabId}`);
    
    if(activeTab && activeSection) {
        activeTab.classList.add("text-blue-600", "border-blue-600", "font-bold");
        activeSection.classList.remove("hidden");
    }

    if (tabId === "gerente") renderProductsTable();
    if (tabId === "historico") renderSalesHistory();
    if (tabId === "config") {
        document.getElementById("cfg-name").value = businessConfig.name || "";
        document.getElementById("cfg-key").value = businessConfig.key || "";
        document.getElementById("cfg-city").value = businessConfig.city || "";
    }
}

function renderItemList() {
    const itemList = document.getElementById("item-list");
    if(!itemList) return;
    itemList.innerHTML = "";
    
    let total = 0;
    currentSaleItems.forEach((item, index) => {
        total += (item.price * item.quantity);
        itemList.innerHTML += `
            <div class="flex justify-between items-center bg-white p-3 rounded shadow-sm border mb-2">
                <div class="flex-grow">
                    <p class="font-bold text-sm text-gray-800">${item.name}</p>
                    <p class="text-xs text-gray-500">R$ ${item.price.toFixed(2)} x ${item.quantity}</p>
                </div>
                <div class="flex items-center gap-3">
                    <span class="font-bold text-blue-600">R$ ${(item.price * item.quantity).toFixed(2)}</span>
                    <button class="text-red-500 font-bold hover:bg-red-50 px-2 rounded" onclick="removeItem(${index})">&times;</button>
                </div>
            </div>`;
    });
    
    const totalEl = document.getElementById("total-price");
    if(totalEl) totalEl.textContent = `R$ ${total.toFixed(2)}`;
}

window.removeItem = function(index) {
    currentSaleItems.splice(index, 1);
    renderItemList();
}

function renderProductsTable() {
    const tbody = document.querySelector("#products-table tbody");
    if(!tbody) return;
    tbody.innerHTML = "";
    for (const code in products) {
        tbody.innerHTML += `
            <tr class="border-b hover:bg-gray-50">
                <td class="p-2 text-xs font-mono">${code}</td>
                <td class="p-2 text-xs">${products[code].name}</td>
                <td class="p-2 text-xs font-bold text-green-600">R$ ${products[code].price.toFixed(2)}</td>
                <td class="p-2 text-xs text-red-500 cursor-pointer font-bold hover:underline" 
                    onclick="deleteProduct('${code}');">Excluir</td>
            </tr>`;
    }
}

window.deleteProduct = function(code) {
    if(confirm(`Excluir o produto "${products[code].name}"?`)) {
        delete products[code];
        saveData();
        renderProductsTable();
    }
}

function renderSalesHistory() {
    const tbody = document.getElementById("history-table-body");
    if(!tbody) return;
    tbody.innerHTML = "";
    
    [...salesHistory].reverse().forEach((sale, index) => {
        const realIndex = salesHistory.length - 1 - index;
        tbody.innerHTML += `
            <tr class="border-b hover:bg-gray-50">
                <td class="p-2 text-xs text-gray-600">${realIndex + 1}</td>
                <td class="p-2 text-[10px] text-gray-500">${sale.date}</td>
                <td class="p-2 text-xs font-bold text-blue-600">R$ ${sale.total.toFixed(2)}</td>
                <td class="p-2 text-xs text-blue-500 font-bold">
                    <button onclick="generateAndShowInvoice(salesHistory[${realIndex}])" class="hover:underline">Ver Nota</button>
                </td>
            </tr>`;
    });
}

function showMessage(msg) {
    const msgText = document.getElementById("message-text");
    const msgBox = document.getElementById("message-box");
    if(msgText && msgBox) {
        msgText.textContent = msg;
        msgBox.classList.remove("hidden");
        msgBox.classList.add("flex");
    } else {
        alert(msg); // Fallback caso os elementos não existam
    }
}

const msgOkBtn = document.getElementById("message-ok-btn");
if(msgOkBtn) {
    msgOkBtn.addEventListener("click", () => {
        document.getElementById("message-box").classList.add("hidden");
        document.getElementById("message-box").classList.remove("flex");
    });
}

// --- NOTA FISCAL ---
window.generateAndShowInvoice = function(sale) {
    let invoiceText = `------------ NOTA FISCAL ------------\n`;
    invoiceText += `LOJA: ${businessConfig.name || "Comércio Acadêmico"}\n`;
    invoiceText += `DATA: ${sale.date}\n`;
    invoiceText += `PAGTO: ${sale.paymentMethod}\n`;
    invoiceText += `-------------------------------------\n`;
    invoiceText += `PRODUTOS:\n`;
    
    sale.items.forEach((item) => {
        invoiceText += `${item.name.padEnd(20)} x${item.quantity}\n`;
        invoiceText += `   Subtotal: R$ ${(item.price * item.quantity).toFixed(2)}\n`;
    });
    
    invoiceText += `-------------------------------------\n`;
    invoiceText += `TOTAL GERAL: R$ ${sale.total.toFixed(2)}\n`;

    if (sale.paymentMethod === "Dinheiro" && sale.amountPaid) {
        invoiceText += `RECEBIDO: R$ ${sale.amountPaid.toFixed(2)}\n`;
        invoiceText += `TROCO: R$ ${sale.change.toFixed(2)}\n`;
    }

    invoiceText += `-------------------------------------\n`;
    invoiceText += `Obrigado pela preferência!\n`;

    const invoiceContentEl = document.getElementById("invoice-content");
    if(invoiceContentEl) {
        invoiceContentEl.textContent = invoiceText;
    }
    
    const invoiceModal = document.getElementById("invoice-modal");
    if(invoiceModal) {
        invoiceModal.classList.remove("hidden");
        invoiceModal.classList.add("flex");
    }
}

// Envio via WhatsApp Destravado
const btnWhatsapp = document.getElementById("send-whatsapp-btn");
if(btnWhatsapp) {
    btnWhatsapp.addEventListener("click", () => {
        const phoneNumber = prompt("Digite o número do cliente (com DDD, apenas números):", "55");
        const cleanNumber = phoneNumber ? phoneNumber.replace(/\D/g, "") : null;

        if (cleanNumber && cleanNumber.length >= 10) {
            const invoiceText = document.getElementById("invoice-content").textContent;
            const encodedText = encodeURIComponent(invoiceText);
            window.open(`https://wa.me/${cleanNumber}?text=${encodedText}`, "_blank");
        } else if (phoneNumber !== null) {
            showMessage("Número inválido. Use DDD e apenas números.");
        }
    });
}
// --- FUNÇÃO DO PIX  ---
window.checkoutPIX = function(total) {
    // Puxa a chave configurada no armazenamento
    const key = (businessConfig.key || "").trim();
    
    // Proteção: Obriga a cadastrar uma chave real na aba Ajustes
    if (!key || key === "CHAVE_EXEMPLO") {
        if (typeof showMessage === "function") {
            showMessage("⚠️ Configure sua chave PIX na aba Ajustes antes de receber via PIX.");
        }
        return false;
    }

    // 1. Atualiza valor na tela do QR Code
    const pixAmountEl = document.getElementById("pix-amount");
    if (pixAmountEl) pixAmountEl.innerText = `R$ ${total.toFixed(2)}`;

    // 2. Limpa o QR Code antigo para não sobrepor
    const qrcodeContainer = document.getElementById("qrcode-container");
    if (qrcodeContainer) qrcodeContainer.innerHTML = "";

    // 3. Gera o QR Code com o payload PIX real
    try {
        const payload = buildPixPayload({
            key: key,
            name: businessConfig.name,
            city: businessConfig.city,
            amount: total
        });

        if (typeof QRCode !== "undefined") {
            new QRCode(qrcodeContainer, {
                text: payload,
                width: 256,
                height: 256,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
        }
    } catch (e) {
        console.error("Erro ao gerar QR Code:", e);
    }

    // 4. Mostra o modal do PIX
    const pixModal = document.getElementById("pix-modal");
    if (pixModal) {
        pixModal.classList.remove("hidden");
        pixModal.classList.add("flex");
    }
    
    return true;
};
