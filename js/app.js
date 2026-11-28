// --- app.js - A Integração - Controla todos os eventos de cliques e botões ---

// Inicialização sem o bloqueio
function inicializarApp() {
    if (typeof loadData === "function") {
      loadData();
    }
}

window.onload = () => {
    inicializarApp();
    switchTab("pdv");
};

// Eventos de troca de Abas
document.getElementById("tab-pdv").addEventListener("click", () => switchTab("pdv"));
document.getElementById("tab-gerente").addEventListener("click", () => switchTab("gerente"));
document.getElementById("tab-historico").addEventListener("click", () => switchTab("historico"));

const tabConfig = document.getElementById("tab-config");
if (tabConfig) {
    tabConfig.addEventListener("click", () => switchTab("config"));
}

// Lógica de exibição do campo de Dinheiro/Troco
document.getElementById("payment-method").addEventListener("change", (e) => {
    const cashContainer = document.getElementById("cash-payment-container");
    const changeDisplay = document.getElementById("change-display");
    
    if (e.target.value === "Dinheiro") {
        cashContainer.classList.remove("hidden");
    } else {
        cashContainer.classList.add("hidden");
        if (changeDisplay) changeDisplay.classList.add("hidden");
    }
});

// Atalho: Apertar ENTER no campo de código adiciona o produto
const productCodeInput = document.getElementById("product-code");
if(productCodeInput) {
    productCodeInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            addItem(); // Chama a função global definida no ui.js ou pdv.js
        }
    });
}

// Evento: Adicionar Item ao Carrinho (Botão)
const addItemBtn = document.getElementById("add-item-btn");
if(addItemBtn) {
    addItemBtn.addEventListener("click", addItem);
}

// Evento: Finalizar Venda
document.getElementById("finalize-btn").addEventListener("click", () => {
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
        // Função externa definida no pix.js/pdv.js
        checkoutPIX(); 
    }
});

// Evento: Cancelar Venda
document.getElementById("cancel-btn").addEventListener("click", () => {
    if (currentSaleItems.length > 0) {
        if (confirm("Deseja realmente cancelar esta venda e limpar o carrinho?")) {
            clearSale();
            showMessage("Venda cancelada com sucesso!");
        }
    } else {
        showMessage("O carrinho já está vazio.");
    }
});

// Confirmação do Pagamento PIX e Geração de Nota
const closePixModalBtn = document.getElementById("close-pix-modal-btn");
if (closePixModalBtn) {
    closePixModalBtn.onclick = () => {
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

        showMessage("✅ Venda PIX registrada e Nota Gerada!");
    };
}

// Fechamento da Nota Fiscal
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'close-invoice-modal-btn') {
        const modal = document.getElementById("invoice-modal");
        if(modal) {
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }
    }
});
// --- Evento: Salvar Novo Produto no Catálogo (Gerir) ---
const saveProdBtn = document.getElementById("save-prod-btn");
if (saveProdBtn) {
    saveProdBtn.addEventListener("click", () => {
        const codeInput = document.getElementById("prod-code-input");
        const nameInput = document.getElementById("prod-name-input");
        const priceInput = document.getElementById("prod-price-input");
        
        const code = codeInput.value.trim();
        const name = nameInput.value.trim();
        const price = parseFloat(priceInput.value);
        
        // Usa a função inteligente que já existe no seu pdv.js!
        if (saveProductToCatalog(code, name, price)) {
            renderProductsTable();
            
            // Limpa os campos
            codeInput.value = "";
            nameInput.value = "";
            priceInput.value = "";
            
            showMessage("✅ Produto salvo com sucesso!");
        } else {
            showMessage("⚠️ Preencha todos os campos corretamente!");
        }
    });
}

// --- Evento: Salvar Configurações (Ajustes) ---
const saveConfigBtn = document.getElementById("save-config-btn");
if (saveConfigBtn) {
    saveConfigBtn.addEventListener("click", () => {
        // Acessa as variáveis globais diretamente, sem o window.
        businessConfig.name = document.getElementById("cfg-name").value.trim();
        businessConfig.key = document.getElementById("cfg-key").value.trim();
        businessConfig.city = document.getElementById("cfg-city").value.trim();
        
        saveData();
        showMessage("✅ Configurações salvas no armazenamento local!");
    });
}
