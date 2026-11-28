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
        console.error("Erro na inicialização:", e);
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
        if (event.target.closest('#add-item-btn')) {
            const code = document.getElementById("product-code").value.trim();
            const qtyStr = document.getElementById("quantity").value;
            const qty = parseInt(qtyStr) || 1; // Garante que será pelo menos 1
            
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

        // --- 3. FINALIZAR VENDA ---
        if (event.target.closest('#finalize-btn')) {
            const total = currentSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const paymentMethod = document.getElementById("payment-method").value;

            if (currentSaleItems.length === 0) {
                if (typeof showMessage === "function") showMessage("⚠️ Adicione itens ao carrinho primeiro!");
                return;
            }

            if (paymentMethod === "Dinheiro") {
                const amountPaidInput = document.getElementById("amount-paid-input");
                const amountPaid = parseFloat(amountPaidInput.value);
                
                if (isNaN(amountPaid) || amountPaid < total) {
                    if (typeof showMessage === "function") showMessage("❌ Valor recebido insuficiente ou inválido.");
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
                if (typeof saveData === "function") saveData();
                if (typeof generateAndShowInvoice === "function") generateAndShowInvoice(sale);
                if (typeof clearSale === "function") clearSale();
                if (typeof renderSalesHistory === "function") renderSalesHistory();
                if (typeof showMessage === "function") showMessage(`✅ Venda Finalizada! Troco: R$ ${change.toFixed(2)}`);
                
            } else if (paymentMethod === "PIX") {
                // CORREÇÃO CRUCIAL AQUI: Passar a variável 'total' para a função PIX
                if (typeof checkoutPIX === "function") checkoutPIX(total); 
            }
        }

        // --- 4. CANCELAR VENDA ---
        if (event.target.closest('#cancel-btn')) {
            if (currentSaleItems.length > 0) {
                if (confirm("Deseja realmente cancelar esta venda e limpar o carrinho?")) {
                    if (typeof clearSale === "function") clearSale();
                    if (typeof renderItemList === "function") renderItemList();
                    if (typeof showMessage === "function") showMessage("Venda cancelada com sucesso!");
                }
            } else {
                if (typeof showMessage === "function") showMessage("O carrinho já está vazio.");
            }
        }

        // --- 5. SALVAR NOVO PRODUTO (GERENCIAR) ---
        if (event.target.closest('#save-prod-btn')) {
            const codeInput = document.getElementById("prod-code-input");
            const nameInput = document.getElementById("prod-name-input");
            const priceInput = document.getElementById("prod-price-input");
            
            const code = codeInput.value.trim();
            const name = nameInput.value.trim();
            
            let priceStr = priceInput.value.replace(',', '.');
            const price = parseFloat(priceStr);
            
            if (!code || !name || isNaN(price)) {
                if (typeof showMessage === "function") showMessage("⚠️ Preencha todos os campos corretamente! (Use apenas números)");
                return;
            }

            if (typeof saveProductToCatalog === "function") {
                saveProductToCatalog(code, name, price);
                if (typeof renderProductsTable === "function") renderProductsTable();
                
                codeInput.value = "";
                nameInput.value = "";
                priceInput.value = "";
                if (typeof showMessage === "function") showMessage("✅ Produto salvo com sucesso!");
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
                    if (typeof showMessage === "function") showMessage("✅ Configurações salvas no armazenamento local!");
                }
            }
        }

        // --- 7. FECHAR MODAIS ---
        if (event.target.closest('#close-pix-modal-btn')) {
            const pixModal = document.getElementById("pix-modal");
            if (currentSaleItems.length === 0) {
                if (pixModal) {
                    pixModal.classList.add("hidden");
                    pixModal.classList.remove("flex");
                }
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
            if (typeof saveData === "function") saveData();

            if (pixModal) {
                pixModal.classList.add("hidden");
                pixModal.classList.remove("flex");
            }

            if (typeof generateAndShowInvoice === "function") generateAndShowInvoice(sale);
            if (typeof clearSale === "function") clearSale();
            if (typeof renderSalesHistory === "function") renderSalesHistory();

            if (typeof showMessage === "function") showMessage("✅ Venda PIX registada e Nota Gerada!");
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
    }
});

// Lógica de exibição do campo de Dinheiro/Troco
const paymentMethodEl = document.getElementById("payment-method");
if (paymentMethodEl) {
    paymentMethodEl.addEventListener("change", (e) => {
        const cashContainer = document.getElementById("cash-payment-container");
        const changeDisplay = document.getElementById("change-display");
        
        if (e.target.value === "Dinheiro") {
            if (cashContainer) cashContainer.classList.remove("hidden");
        } else {
            if (cashContainer) cashContainer.classList.add("hidden");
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
            const qty = parseInt(document.getElementById("quantity").value) || 1;
            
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
