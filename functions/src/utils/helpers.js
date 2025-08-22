
/**
 * Normaliza uma string para uso em IDs de documentos ou comparações, removendo caracteres especiais e convertendo para minúsculas.
 * @param {string} text - O texto a ser normalizado.
 * @returns {string} O texto normalizado.
 */
export function normalize(text) {
    return text?.toLowerCase().trim().replace(/[^a-z0-9]/g, '') || '';
}

/**
 * Analisa as descrição da transação e indica uma possível categoria:
 * @param { string } description - descriçÃo da transação
 * @returns { string } A categoria indicada
 */
export function suggestedCategory(description){
    let suggestedCategory = "Outros";

    const lowerDesc = description?.toLowerCase();

    if(lowerDesc.includes('supermercado') || lowerDesc.includes('mercado') || lowerDesc.includes('superm') || lowerDesc.includes('comercial')){
        suggestedCategory = 'Alimentação'
    }else if (lowerDesc.includes('uber') || lowerDesc.includes('99') || lowerDesc.includes('transporte') || lowerDesc.includes('taxi')){
        suggestedCategory = 'Transporte'
    }else if(lowerDesc.includes('farmacia') || lowerDesc.includes('drograria') || lowerDesc.includes('saude')){
        suggestedCategory = 'Saúde'
    }else if (lowerDesc.includes('salario') || lowerDesc.includes('depos')) {
        suggestedCategory = 'Salário';
    }else if (lowerDesc.includes('restaurante') || lowerDesc.includes('pizza') || lowerDesc.includes('cafe') || lowerDesc.includes('lanche') || lowerDesc.includes('restau')) {
        suggestedCategory = 'Alimentação';
    } else if (lowerDesc.includes('luz')|| lowerDesc.includes('energia') || lowerDesc.includes('agua') || lowerDesc.includes('aluguel') || lowerDesc.includes('internet') || lowerDesc.includes('gas')) {
        suggestedCategory = 'Moradia';
    }else if (lowerDesc.includes('academia') || lowerDesc.includes('esporte')) {
        suggestedCategory = 'Esportes';
    } else if (lowerDesc.includes('netflix') || lowerDesc.includes('spotify') || lowerDesc.includes('streaming') || lowerDesc.includes('apple') || lowerDesc.includes('amazonprimebr') || lowerDesc.includes('amazon') || lowerDesc.includes('openai') || lowerDesc.includes('youtube') || lowerDesc.includes('ifood') || lowerDesc.includes('google')) {
        suggestedCategory = 'Assinaturas Digitais';
    }else if(lowerDesc.includes('udemy')){
        suggestedCategory = 'Educação'
    }else if(lowerDesc.includes('allugator')){
        suggestedCategory = 'Assinaturas Equipamentos'
    }else if(lowerDesc.includes('estorno')){
        suggestedCategory = 'Estornos'
    }else if(lowerDesc.includes('rotativo') || lowerDesc.includes('anuidade') || lowerDesc.includes('tarifa') || lowerDesc.includes('encargos')){
        suggestedCategory = 'Encargos'
    }else if(lowerDesc.includes('inclusao')){
        suggestedCategory = 'Pagamento Fatura'
    }else if(lowerDesc.includes('ifd*')){
        suggestedCategory = 'Alimentação'
    }
    
    return suggestedCategory
}

/**
 * Analisa uma descrição de transação OFX para extrair um nome de entidade e um tipo de categoria parseado.
 * Esta é a sua lógica de categorização baseada em palavras-chave.
 * @param {string} description - A descrição da transação a ser analisada.
 * @returns {{entityName: string, parsedTransactionCategoryType: string}} Um objeto com o nome da entidade e o tipo de categoria.
 */
export function parseOfxDescription(description) {
    let entityName = description; // Padrão: a descrição inteira é a entidade
    let parsedTransactionCategoryType = 'General'; // Padrão

    const lowerDesc = description?.toLowerCase();

    if (lowerDesc.includes('supermercado') || lowerDesc.includes('mercado') || lowerDesc.includes('superm')) {
        entityName = 'Alimentação';
        parsedTransactionCategoryType = 'Food';
    } else if (lowerDesc.includes('uber') || lowerDesc.includes('99') || lowerDesc.includes('transporte') || lowerDesc.includes('taxi')) {
        entityName = 'Transporte';
        parsedTransactionCategoryType = 'Transport';
    } else if (lowerDesc.includes('farmacia') || lowerDesc.includes('drogaria') || lowerDesc.includes('saude')) {
        entityName = 'Saúde';
        parsedTransactionCategoryType = 'Health';
    } else if (lowerDesc.includes('salario') || lowerDesc.includes('depos')) {
        entityName = 'Salário';
        parsedTransactionCategoryType = 'Income';
    } else if (lowerDesc.includes('restaurante') || lowerDesc.includes('pizza') || lowerDesc.includes('cafe') || lowerDesc.includes('lanche')) {
        entityName = 'Alimentação';
        parsedTransactionCategoryType = 'Food';
    } else if (lowerDesc.includes('luz') || lowerDesc.includes('agua') || lowerDesc.includes('aluguel') || lowerDesc.includes('internet') || lowerDesc.includes('gas')) {
        entityName = 'Moradia';
        parsedTransactionCategoryType = 'Utilities';
    } else if (lowerDesc.includes('academia') || lowerDesc.includes('esporte')) {
        entityName = 'Esportes';
        parsedTransactionCategoryType = 'Sports';
    } else if (lowerDesc.includes('netflix') || lowerDesc.includes('spotify') || lowerDesc.includes('streaming') || lowerDesc.includes('apple') || lowerDesc.includes('amazonprimebr') || lowerDesc.includes('amazon') || lowerDesc.includes('openai') || lowerDesc.includes('youtube') || lowerDesc.includes('ifood') || lowerDesc.includes('google')) {
        entityName = 'Assinaturas Digitais';
        parsedTransactionCategoryType = 'Subscriptions';
    }else if(lowerDesc.includes('udemy')){
        entityName = 'Educação'
        parsedTransactionCategoryType = 'Education'
    }else if(lowerDesc.includes('allugator')){
        entityName = 'Assinaturas Equipamentos'
        parsedTransactionCategoryType = 'Equipment Subscriptions'
    }else if(lowerDesc.includes('estorno')){
        entityName = 'Estornos'
        parsedTransactionCategoryType = 'Reversal'
    }else if(lowerDesc.includes('rotativo') || lowerDesc.includes('anuidade') || lowerDesc.includes('tarifa') || lowerDesc.includes('encargos')){
        entityName = 'Encargos'
        parsedTransactionCategoryType = 'Charges'
    }else if(lowerDesc.includes('inclusao')){
        entityName = 'Pagamento Fatura'
        parsedTransactionCategoryType = 'Invoice Payment'
    }else if(lowerDesc.includes('ifd*')){
        entityName = 'Alimentação'
        parsedTransactionCategoryType = 'Food'
    }

    return { entityName, parsedTransactionCategoryType };
}