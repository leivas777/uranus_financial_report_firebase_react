export const parseOfxDescription = (description) => {
    if(!description || typeof description !== 'string'){
        return {parsedTransactionCategoryType: "Descrição Livre", entityName:""}
    }

    const lowerDesc = description.toLowerCase().trim()
    let parsedTransactionCategoryType = "Descrição Livre"
    let entityName = lowerDesc

    const patterns =[
        {
            regex:/\b(?:rend(?:e|imento|imentos)|investimento)\b/i,
            type: "Investimento",
            extractEntity: (fullLowerDescription) => {
                const hyphenKeywordMatch = fullLowerDescription.match(/^(.*?)\s*-\s*.*?\b(?:rend(?:e|imento|imentos)|investimento)\b/i)
                if(hyphenKeywordMatch && hyphenKeywordMatch[1]){
                    return hyphenKeywordMatch[1].trim()
                }
            return fullLowerDescription
            },
        },
        {
            regex: /\b(?:tarifa\s*)\b/i,
            type: "Tarifa de Serviços",
            extractEntity: (fullLowerDescription) => {
                const wordMatch = fullLowerDescription.match(/\b(?:tarifa\s*)\b(.*?)\s*-\s*.*?/i)
                if(wordMatch && wordMatch[1]){
                    return wordMatch[1].trim()
                }
            return fullLowerDescription
            }
        },
        {
            regex: /\b(?:darf)/i,
            type: "Impostos",
            extractEntity: (match) => match[2]
        },
        {
            regex: /\b(?:ipva)/i,
            type: "Impostos",
            extractEntity: (match) => match[2]
        },
        {
            regex: /\b(?:pgto|pagamento\s+)?cdc\s*\b/i,
            type: "Empréstimo",
            extractEntity: (match) => match[2]
        },
        {
            regex: /^(compra\s+(?:com\s+)?cart[aã]o)\s*(?:-\s*\d{2}\/\d{2}(?:\s*\d{2}:\d{2})?)?\s*(.*)/,
            type: "Compra com Cartão",
            extractEntity: (match) => match[2]
        },
        {
            regex: /^(pgto\s+titulo|pagamento\s+titulo|pagto\s)\s*(.*)/,
            type: "Pagamento Título",
            extractEntity: (match) => match[2],
        },
            // Ex: "TRANSF ENVIADA PARA JOAO" ou "TRANSF RECEBIDA DE JOAO"
        {
            regex: /^(transf\s+enviada\s+para|transferencia\s+enviada\s+para)\s*(.*)/,
            type: "Transferência Enviada",
            extractEntity: (match) => match[2],
        },
        {
            regex: /^(transf\s+recebida\s+de|transferencia\s+recebida\s+de)\s*(.*)/,
            type: "Transferência Recebida",
            extractEntity: (match) => match[2],
        },
        // Ex: "SAQUE BB 0101"
        {
            regex: /^(saque)\s*(.*)/,
            type: "Saque",
            extractEntity: (match) => match[2],
        },
        // Ex: "PIX RECEBIDO JOAO" ou "PIX ENVIADO MARIA"
        {
            regex: /^(pix\s+(?:\s*-\s)?recebido)\s*(.*)/,
            type: "PIX Recebido",
            extractEntity: (match) => match[2],
        },
        {
            regex: /^(pix\s+(?:\s*-\s)?enviado)\s*(.*)/,
            type: "PIX Enviado",
            extractEntity: (match) => match[2],
        },
        // Ex: "COMPRA XXXX" ou "COMPRA - XXXX"
        {
            regex: /^(compra)\s*(?:-\s*)?(.*)/,
            type: "Compra",
            extractEntity: (match) => match[2],
        },
        // Ex: "DEPOSITO BANCARIO XXX"
        {
            regex: /^(deposito)\s*(?:-\s*)?(.*)/,
            type: "Depósito",
            extractEntity: (match) => match[2],
        },
        {
            regex: /^(dep)\s*(?:-\s*)?(.*)/,
            type: "Depósito",
            extractEntity: (match) => match[2],
        },
        {
            regex:/^(pagamento\s+(?:de\s+)?boleto)\s*(?:-\s*\d{2}\/\d{2}(?:\s*\d{2}:\d{2})?)?\s*(.*)/,
            type: "Pagamento de Boleto",
            extractEntity: (match) => match[2]
        },
        {
            regex:/^(proventos\s+(?:ted\s+(?:\s*-\s)))\s*?(?:-\s*\d{2}\/\d{2}(?:\s*\d{2}:\d{2})?)?\s*(.*)/,
            type: "Salário",
            extractEntity: (match) => match[2]
        },

    ];

    for (const p of patterns){
        const match = lowerDesc.match(p.regex)
        if(match){
            parsedTransactionCategoryType = p.type;
            if(p.type === "Investimento" || p.type === "Tarifa de Serviços"){
                entityName = p.extractEntity(lowerDesc)
            }else{
                entityName = p.extractEntity(match)
            }
            entityName = entityName || lowerDesc
            break
        }
    }
    const initialEntityName = entityName; //Guarda o nome original da entidade antes da limpeza

    // Remove padrões de data/hora (ex: " - dd/mm hh:mm")
    entityName = entityName.replace(/\s*-\s*\d{2}\/\d{2}(?:\/\d{4})?(?:\s*(?:\d{2}:\d{2})?)?\s*/, ' ').trim();
    entityName = entityName.replace(/\s*-\s*\d{2}-\d{2}(?:-\d{4})?(?:\s*(?:\d{2}:\d{2})?)?\s*/, ' ').trim();
    // Remove sequências numéricas no final (ex: códigos de transação)
    entityName = entityName.replace(/\s+\d{4,}(?:\s+\d+)?$/, '').trim(); 
    entityName = entityName.replace(/\s+\d{2}\/\d{2}(?:\s+\d{4})?$/, '').trim(); 
    console.log("Entidade após o replace:", entityName)
        

    // Se a entidade foi modificada (algo foi removido), indica que era uma transação genérica.
    if(parsedTransactionCategoryType === "Descrição Livre" && entityName !== initialEntityName){
        parsedTransactionCategoryType = "Transação Genérica"
    }
    
    //Capitaliza a primeira letra e coloca a entidade em maiúsculas
    parsedTransactionCategoryType = parsedTransactionCategoryType.charAt(0).toUpperCase() + parsedTransactionCategoryType.slice(1)
    entityName = entityName.toUpperCase().trim()
    console.log("Entidade após o Upper",entityName)

    //Verifica se entidade está vazia
    if(entityName === ''){
        entityName = "DESCONHECIDO"
    }

    return {
        parsedTransactionCategoryType,
        entityName
    }
}