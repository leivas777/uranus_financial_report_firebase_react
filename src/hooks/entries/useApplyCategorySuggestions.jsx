// hooks/entries/useApplyCategorySuggestions.js

import { db } from "../../firebase/config"
import {
    collection,
    query,
    where,
    getDocs
} from "firebase/firestore";

import { parseOfxDescription } from '../../context/parseOfxDescription'; // Mantenha o caminho correto

const normalize = (text) => {
    return text?.toLowerCase().trim() || ""
};

export const applyCategorySuggestions = async (userId, transactions, updateCategoryCallback) => {
    if (!userId || !Array.isArray(transactions) || transactions.length === 0) return;
    if (typeof updateCategoryCallback !== "function") {
        console.error("updateCategoryCallback não é uma função válida. Não é possível aplicar sugestões.");
        return;
    }

    try {
        const suggestionsRef = collection(db, `users/${userId}/categorySuggestions`);

        const promises = transactions.map(async(tx) => {
            // *** AQUI ESTÁ A CORREÇÃO: Usar processedDescription e confirmedCategory ***
            const { processedDescription, type, confirmedCategory, id } = tx;
            
            // Verifica campos essenciais para processamento de sugestão
            if(!processedDescription || !type || !id){
                console.warn("Transação inválida (processedDescription/type/id ausente), pulando sugestão de categoria:", tx);
                return;
            }

            // Usa processedDescription para extrair entidade e tipo
            const { parsedTransactionCategoryType, entityName } = parseOfxDescription(processedDescription);
            const suggestionTransactionType = type === "DEBIT" ? "Expense": "Income";

            if(!entityName || ! parsedTransactionCategoryType){
                // Este console.warn pode ser excessivo para casos onde parseOfxDescription não encontra entidade.
                // console.warn("Entidade ou tipo de categoria parseado ausente, pulando sugestão para:", processedDescription);
                return;
            }

            // Opcional: Se a transação já tem uma categoria confirmada (e não é 'Outros'), pode pular a sugestão
            // Remova ou ajuste esta condição se você quer que as sugestões tentem sobrescrever categorias existentes.
            if (confirmedCategory && confirmedCategory !== 'Outros') {
                // console.log(`Transação ID ${id} já possui categoria confirmada '${confirmedCategory}'. Pulando sugestão.`);
                return;
            }

            const q = query(
                suggestionsRef,
                where("transactionType", "==", suggestionTransactionType),
                where("description", "==", entityName), // O campo 'description' na sugestão corresponde ao 'entityName' extraído
                where("parsedTransactionCategoryType", "==", parsedTransactionCategoryType),
                where("type", "==", type) // Usa o tipo original da transação
            );

            const snapshot = await getDocs(q);
            if(!snapshot.empty){
                const suggestedCat = snapshot.docs[0].data().category;
                // Compara a sugestão com a categoria já confirmada da transação
                if(suggestedCat && suggestedCat !== confirmedCategory){ 
                    updateCategoryCallback(id, suggestedCat);
                    console.log(`[Sugestão Aplicada] Transação ID: ${id}, Descrição Processada: "${processedDescription}", Entidade: "${entityName}", Tipo Parseado: "${parsedTransactionCategoryType}", Categoria Sugerida: "${suggestedCat}"`);
                }
            }
        });
        await Promise.all(promises);
    } catch (error) {
        console.warn("Erro ao aplicar sugestões de categoria:", error);
    }
};

// Remova o hook useApplyCategorySuggestions se ele não é mais usado em nenhum outro lugar
// e você apenas exporta a função applyCategorySuggestions.
// export default {useApplyCategorySuggestions}; // REMOVA ESTA LINHA