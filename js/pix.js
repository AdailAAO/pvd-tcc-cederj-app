//-------------PIX (BR Code)--------------//
// Gera o payload "Pix Copia e Cola" estático conforme o padrão EMV/BR Code do Banco Central.

// Campo EMV: ID (2 dígitos) + tamanho (2 dígitos) + valor
function pixField(id, value) {
    return id + String(value.length).padStart(2, "0") + value;
}

// Remove acentos e caracteres fora do padrão aceito, limitando o tamanho
function pixSanitize(text, maxLength) {
    return String(text || "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^A-Za-z0-9 ]/g, "")
        .trim()
        .toUpperCase()
        .substring(0, maxLength);
}

// Normaliza a chave: CPF/CNPJ formatados viram só dígitos; celular com DDD ganha +55
function pixNormalizeKey(key) {
    key = String(key || "").trim();
    if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(key)) return key.replace(/\D/g, "");          // CPF formatado
    if (/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(key)) return key.replace(/\D/g, "");  // CNPJ formatado
    if (/^\(\d{2}\)\s?9?\d{4}-?\d{4}$/.test(key)) return "+55" + key.replace(/\D/g, ""); // (21) 99999-9999
    if (key.includes("@")) return key.toLowerCase();                                    // e-mail
    return key.replace(/\s/g, "");
}

// CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no campo 63
function pixCRC16(payload) {
    let crc = 0xFFFF;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let bit = 0; bit < 8; bit++) {
            crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
            crc &= 0xFFFF;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildPixPayload({ key, name, city, amount, txid = "***" }) {
    const merchantAccount =
        pixField("00", "br.gov.bcb.pix") +
        pixField("01", pixNormalizeKey(key));

    let payload =
        pixField("00", "01") +                          // Payload Format Indicator
        pixField("26", merchantAccount) +               // Conta do recebedor (chave Pix)
        pixField("52", "0000") +                        // Merchant Category Code
        pixField("53", "986") +                         // Moeda: BRL
        (amount > 0 ? pixField("54", amount.toFixed(2)) : "") +
        pixField("58", "BR") +
        pixField("59", pixSanitize(name, 25) || "RECEBEDOR") +
        pixField("60", pixSanitize(city, 15) || "BRASIL") +
        pixField("62", pixField("05", txid));           // Identificador da transação

    payload += "6304";
    return payload + pixCRC16(payload);
}
