// --- app.js - A Integração - Controla todos os eventos de cliques e botões ---

// Inicialização
function inicializarApp() {
    if (typeof loadData === "function") {
        loadData();
    }
}

window.onload = () => {
    try {
        inicializarApp();
        switchTab("pdv");
    } catch(e) {
        alert("Erro na inicialização: " + e.message);
    }
};

// Delegação de eventos global: Captura TODOS os cliques da tela de forma garantida
document.addEventListener('click', function(event) {
    try {
        // --- 1. TROCA DE ABAS ---
        if (event.target.closest('#tab-pdv')) switchTab("pdv");
        if (event.target.closest('#tab-gerente')) switchTab("gerente");
        if (event.target.closest('#tab-historico')) switchTab("historico");
        if (event.target.closest('#tab-config')) switchTab("config");

        // --- 2. ADICIONAR ITEM (PDV) ---
const productCodeInput = document.getElementById("product-code");
if(productCodeInput) {
    productCodeInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            const code = document.getElementById("product-code").value.trim();
            const qty = parseInt(document.getElementById("quantity").value) || 1;
            
            // Usa a função correta do pdv.js
            if (typeof addItemToCart === "function") {
                if (addItemToCart(code, qty)) {
                    if (typeof renderItemList === "function") renderItemList();
                    document.getElementById("product-code").value = "";
                    document.getElementById("quantity").value = "1";
                } else {
                    if (typeof showMessage === "function") showMessage("Produto não encontrado.");
                }
            }
        }
    });
}

        // --- 3. FINALIZAR VENDA ---
        if (event.target.closest('#finalize-btn')) {
            const total = currentSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const paymentMethod = document.getElementById("payment-method").value;

            if (currentSaleItems.length === 0) {
                showMessage("⚠️ Adicione itens ao carrinho primeiro!");
                return;
            }

            if (paymentMethod === "Dinheiro") {
                const amountPaidInput = document.getElementById("amount-paid-input");
                const amountPaid = parseFloat(amountPaidInput.value);
                
                if (isNaN(amountPaid) || amountPaid < total) {
                    showMessage("❌ Valor recebido insuficiente ou inválido.");
                    return;
                }

                const change = amountPaid - total;
                const sale = {
                    date: new Date().toLocaleString(),
                    total: total,
                    paymentMethod: "Dinheiro",
                    items: [...currentSaleItems],
                    amountPaid: amountPaid,
                    change: change
                };

                salesHistory.push(sale);
                saveData();
                generateAndShowInvoice(sale);
                clearSale();
                renderSalesHistory();
                showMessage(`✅ Venda Finalizada! Troco: R$ ${change.toFixed(2)}`);
                
            } else if (paymentMethod === "PIX") {
                if (typeof checkoutPIX === "function") checkoutPIX(); 
            }
        }

        // --- 4. CANCELAR VENDA ---
        if (event.target.closest('#cancel-btn')) {
            if (currentSaleItems.length > 0) {
                if (confirm("Deseja realmente cancelar esta venda e limpar o carrinho?")) {
                    clearSale();
                    renderItemList();
                    showMessage("Venda cancelada com sucesso!");
                }
            } else {
                showMessage("O carrinho já está vazio.");
            }
        }

        // --- 5. SALVAR NOVO PRODUTO (GERENCIAR) ---
        if (event.target.closest('#save-prod-btn')) {
            const codeInput = document.getElementById("prod-code-input");
            const nameInput = document.getElementById("prod-name-input");
            const priceInput = document.getElementById("prod-price-input");
            
            const code = codeInput.value.trim();
            const name = nameInput.value.trim();
            
            // CORREÇÃO: Transforma vírgula em ponto antes de analisar o número
            let priceStr = priceInput.value.replace(',', '.');
            const price = parseFloat(priceStr);
            
            if (!code || !name || isNaN(price)) {
                showMessage("⚠️ Preencha todos os campos corretamente! (Use apenas números)");
                return;
            }

            if (typeof saveProductToCatalog === "function") {
                saveProductToCatalog(code, name, price);
                if (typeof renderProductsTable === "function") renderProductsTable();
                
                codeInput.value = "";
                nameInput.value = "";
                priceInput.value = "";
                showMessage("✅ Produto salvo com sucesso!");
            } else {
                alert("Erro: O arquivo pdv.js não está a comunicar corretamente.");
            }
        }

        // --- 6. SALVAR CONFIGURAÇÕES (AJUSTES) ---
        if (event.target.closest('#save-config-btn')) {
            if (typeof businessConfig !== "undefined") {
                businessConfig.name = document.getElementById("cfg-name").value.trim();
                businessConfig.key = document.getElementById("cfg-key").value.trim();
                businessConfig.city = document.getElementById("cfg-city").value.trim();
                
                if (typeof saveData === "function") {
                    saveData();
                    showMessage("✅ Configurações salvas no armazenamento local!");
                }
            } else {
                alert("Erro: O arquivo storage.js não está a comunicar corretamente.");
            }
        }

        // --- 7. FECHAR MODAIS ---
        if (event.target.closest('#close-pix-modal-btn')) {
            const pixModal = document.getElementById("pix-modal");
            if (currentSaleItems.length === 0) {
                pixModal.classList.add("hidden");
                pixModal.classList.remove("flex");
                return;
            }

            const total = currentSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const sale = {
                date: new Date().toLocaleString(),
                total: total,
                paymentMethod: "PIX",
                items: [...currentSaleItems]
            };

            salesHistory.push(sale);
            saveData();

            pixModal.classList.add("hidden");
            pixModal.classList.remove("flex");

            generateAndShowInvoice(sale);
            clearSale();
            renderSalesHistory();

            showMessage("✅ Venda PIX registada e Nota Gerada!");
        }
        
        if (event.target.closest('#close-invoice-modal-btn')) {
            const modal = document.getElementById("invoice-modal");
            if(modal) {
                modal.classList.add("hidden");
                modal.classList.remove("flex");
            }
        }

    } catch(e) {
        console.error(e);
        alert("Erro ao executar ação: " + e.message);
    }
});

// Lógica de exibição do campo de Dinheiro/Troco
const paymentMethodEl = document.getElementById("payment-method");
if (paymentMethodEl) {
    paymentMethodEl.addEventListener("change", (e) => {
        const cashContainer = document.getElementById("cash-payment-container");
        const changeDisplay = document.getElementById("change-display");
        
        if (e.target.value === "Dinheiro") {
            cashContainer.classList.remove("hidden");
        } else {
            cashContainer.classList.add("hidden");
            if (changeDisplay) changeDisplay.classList.add("hidden");
        }
    });
}

// Atalho: Apertar ENTER no campo de código adiciona o produto
const productCodeInput = document.getElementById("product-code");
if(productCodeInput) {
    productCodeInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            const code = document.getElementById("product-code").value.trim();
            const qty = parseInt(document.getElementById("quantity").value);
            if (typeof addItemToCart === "function") {
                if (addItemToCart(code, qty)) {
                    renderItemList();
                    document.getElementById("product-code").value = "";
                    document.getElementById("quantity").value = "1";
                } else {
                    showMessage("Produto não encontrado.");
                }
            }
        }
    });
}
