import { useState, useEffect, useCallback} from "react";
import { db } from "../../firebase/config";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  writeBatch,
  Timestamp,
  addDoc,
  updateDoc
} from "firebase/firestore";
import { parseOfxDescription } from "../../context/parseOfxDescription";


const useOfxReviewData = (ofxUploadId, userId) => {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState(
    new Set()
  );

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      if (!ofxUploadId || !userId) {
        setError("ID de upload ou ID de usuário inválido.");
        setLoading(false);
        return;
      }

      try {
        const stagedTransRef = collection(
          db,
          `users/${userId}/staged_transactions`
        );
        const qStaged = query(
          stagedTransRef,
          where("ofxUploadId", "==", ofxUploadId)
        );
        const stagedSnapshot = await getDocs(qStaged);
        const fetchedTransactions = stagedSnapshot.docs.map((doc) => {
            const {
                date: rawDate,
                category: rawCategory,
                existsInDb,
                existingDocId,
                currentCategoryInDb,
                ...restOfData
            } = doc.data()

            let transactionDate;
            if(rawDate instanceof Timestamp){
                transactionDate = rawDate.toDate();
            }else if(typeof rawDate === 'string'){
                transactionDate = new Date(rawDate)
            }else{
                transactionDate = new Date()
            }
            return{
                id: doc.id,
                date: transactionDate,
                category: rawCategory || "Outros",
                existsInDb: existsInDb,
                existingDocId: existingDocId,
                currentCategoryInDb: currentCategoryInDb,
                ...restOfData
            }
          
        });
        setTransactions(fetchedTransactions);
        
        try {
          const categoriesRef = collection(db, `users/${userId}/categories`);
          const categoriesSnapshot = await getDocs(categoriesRef);

          const fetchedUserCategories = categoriesSnapshot.docs
          .map((doc) => doc.data().name)
          .filter((name) => name)

            let combinedCategories = [...fetchedUserCategories]
            try{
              const globalCategoriesRef = collection(db, "globalCategories")
              const globalCategoriesSnapshot = await getDocs(globalCategoriesRef)
              if(!globalCategoriesSnapshot.empty){
                const globalCats = globalCategoriesSnapshot.docs
                .map((doc) => doc.data().name)
                .filter((name) => name)
                combinedCategories = Array.from(new Set([...combinedCategories, ...globalCats]))
              }else{
                console.warn("Nenhuma categoria global encontrada.")
              }
            }catch(globalErr){
              console.warn("Erro ao buscar categorias globais:", globalErr)
            }
            setCategories(combinedCategories);
          } catch (catErr) {
          console.warn("Coleção de categorias não encontrada ou erro na leitura:", catErr);
          setCategories([]);
        }
        
      } catch (error) {
        console.error("Erro ao carregar dados para revisão do OFX:", error);
        setError("Não foi possível carregar os dados para revisão.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [ofxUploadId, userId]);

  // 2. Funções de manipulação de estado local das transações

  // Atualiza a categoria de uma transação específica
  const updateTransactionCategory = useCallback(
    (transactionId, newCategory) => {
      setTransactions((prevTransactions) =>
        prevTransactions.map((t) =>
          t.id === transactionId ? { ...t, category: newCategory } : t
        )
      );
    },
    []
  );

  // Adiciona uma nova categoria à lista (localmente e para persistência futura)
  const addCategory = useCallback(
    async(newCategoryName, type) => {
      if(
        newCategoryName &&
        typeof newCategoryName === "string" &&
        !categories.includes(newCategoryName)
      ){
        try{
          const catRef = collection(db, `users/${userId}/categories`)
          await addDoc(catRef, {
            name: newCategoryName,
            type,
            isCustom: true
          })
          setCategories((prev) => [...prev, newCategoryName])
          console.log(`Categoria "${newCategoryName}" criada com sucesso no Firestore.`)
          return true
        }catch(err){
          console.error(`Erro ao criar a categoria "${newCategoryName}":`, err)
          return false
        }
      }
    },
    [categories, userId]
  );


  // Sugere categoria para uma transação com bas eno histórico do usuário
  const suggestedCategoryForTransaction = useCallback(async (transactionType, description, type) => {
    try{
      const normalizedDescription = description.toLowerCase().trim()
      const normalizedTransactionType = transactionType.toLowerCase().trim()

      const suggestionRef = collection(db, `users/${userId}/categorySuggestions`)
      const q = query(
        suggestionRef,
        where("transactionType", "==", normalizedTransactionType),
        where("description", "==", normalizedDescription),
        where("type", "==", type)
      )
      const snapshot = await getDocs(q)

      if(!snapshot.empty){
        const match = snapshot.docs[0].data()
        return match.category
      }
    }catch(err){
      console.warn("Erro ao buscar sugestão de categoria:", err)
    }
    return null
  }, [userId])

  // Gerencia a seleção de transações para exclusão em massa
  const toggleSelectTransaction = useCallback((transactionId) => {
    setSelectedTransactionIds((prevSelected) => {
      const newSelected = new Set(prevSelected);
      if (newSelected.has(transactionId)) {
        newSelected.delete(transactionId);
      } else {
        newSelected.add(transactionId);
      }
      return newSelected;
    });
  }, []);

  // Seleciona/desseleciona todas as transações
  const toggleSelectAllTransactions = useCallback(
    () => {
      if (selectedTransactionIds.size === transactions.length) {
        setSelectedTransactionIds(new Set());
      } else {
        setSelectedTransactionIds(new Set(transactions.map((t) => t.id)));
      }
    },
    [selectedTransactionIds,transactions]
  );

  // Remove transações selecionadas da lista LOCAL
  const removeSelectedTransactions = useCallback(() => {
    setTransactions((prevTransactions) =>
      prevTransactions.filter((t) => !selectedTransactionIds.has(t.id))
    );
    setSelectedTransactionIds(new Set());
  }, [selectedTransactionIds, transactions]);

  // 3. Funções para ações finais (Confirmar/Cancelar) - INTERAÇÃO COM FIREBASE/CLOUD FUNCTIONS

  const confirmReview = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const batch = writeBatch(db);

      for (const t of transactions) {
        const {
          id: stagedDocId,
          ofxUploadId: _,
          status: __,
          existsInDb,
          existingDocId,
          currentCategoryInDb,
          ...transactionToSave
        } = t;

        let dateToSave = transactionToSave.date;

        if (dateToSave instanceof Timestamp) {
          dateToSave = dateToSave.toDate();
        }

        if (!(dateToSave instanceof Date) || isNaN(dateToSave.getTime())) {
          console.error(
            "Erro; Data da transação não é um objeto Date válido para salvar. Pulando transação.",
            transactionToSave.date
          );
          continue;
        }
        transactionToSave.date = Timestamp.fromDate(dateToSave);

        if (existsInDb) {
          if (transactionToSave.category !== currentCategoryInDb) {
            const existingRef = doc(
              db,
              `users/${userId}/transactions`,
              existingDocId
            );
            batch.update(existingRef, {
              category: transactionToSave.category,
              updatedAt: Timestamp.now(),
            });
          } else {
            console.log(
              `Transação existente(ID: ${existingDocId}) não teve categoria alterada. Nenhuma atualização necessária.`
            );
          }
        } else {
          const newDocRef = doc(collection(db, `users/${userId}/transactions`));
          transactionToSave.source = "OFX Upload";
          transactionToSave.createdAt = Timestamp.now();
          transactionToSave.updatedAt = Timestamp.now();
          batch.set(newDocRef, transactionToSave);
          console.log(
            `Adicionando nova transação. Categoria: ${transactionToSave.category}, ID temporário: ${stagedDocId}`
          );

          // Salvar sugestão em categorySuggestions
          const { parsedTransactionCategoryType, entityName } = parseOfxDescription(transactionToSave.description)

          const suggestionTransactionType = transactionToSave.type === "DEBIT"? "Expense": "Income"

          if (
            entityName &&
            suggestionTransactionType &&
            transactionToSave.category &&
            transactionToSave.type &&
            parsedTransactionCategoryType
          ) {
            try {
              const suggestionRef = collection(
                db,
                `users/${userId}/categorySuggestions`
              );
              
              await addDoc(suggestionRef, {
                transactionType: suggestionTransactionType,
                description: entityName,
                parsedTransactionCategoryType: parsedTransactionCategoryType,
                category: transactionToSave.category,
                type: transactionToSave.type,
                createdAt: Timestamp.now(),
              });
              console.log(`[DEBUG Sugestão] Sugestão Salva com sucesso para: ${normalizedDescription}`)
            } catch (suggestionErr) {
              console.warn("Erro ao salvar sugestão de categoria:", suggestionErr);
            }
          }else{
            console.warn("[Debug Sugestão] Pulando salvamento de sugestão: dados incompletos ou vazios.", {
              description: normalizedDescription,
              transactionType: suggestionTransactionType,
              category: transactionToSave.category,
              type: transactionToSave.type
          })
        }}        
      }

      const existingCategoriesNames = new Set(categories);
      const categoriesToPersist = new Set();

      transactions.forEach((t, index) => {

        if(typeof t!== 'object' || t === null){
            console.warn(`Skipping malformed transaction at index ${index} for category persistence:`, t)
            return;
        }

        const currentCategory = t.category
        
        if(currentCategory && typeof currentCategory === 'string' && !existingCategoriesNames.has(currentCategory)){
            categoriesToPersist.add(currentCategory)
        }
      })

      for (const newCatName of categoriesToPersist) {
        try{
        const catRef = collection(db, `users/${userId}/categories`);
        const matchingTransaction = transactions.find(
          (t) => t.category === newCatName
        )
        const typeFromTransaction = 
          matchingTransaction && matchingTransaction.type === "CREDIT"
          ? "income"
          : "expense"
        console.log("Tentando criar categoria:", newCatName,"para o usuário:", userId);
        await addDoc(catRef, {
          name: newCatName,
          type: typeFromTransaction,
          isCustom: true,
        });
        console.log("Nova categoria criada:", newCatName)
      }catch(err){
        console.error(`Falha ao criar a categoria "${newCatName}" para o usuário ${userId}:`, err)
      }
      }

      // Deleta as transações temporárias originais da staged_transactions (ou marca como processadas)
      const stagedTransRef = collection(
        db,
        `users/${userId}/staged_transactions`
      );
      const qStagedToDelete = query(
        stagedTransRef,
        where("ofxUploadId", "==", ofxUploadId)
      );
      const stagedSnapshotToDelete = await getDocs(qStagedToDelete);
      stagedSnapshotToDelete.docs.forEach((docToDelete) => {
        batch.delete(doc(stagedTransRef, docToDelete.id));
      });

      await batch.commit();

      setTransactions([]);
      setSelectedTransactionIds(new Set());
      return true;
    } catch (err) {
      console.error("Erro ao confirmar revisão do OFX:", err);
      setError("Não foi possível confirmar o extrato. Tente Novamente");
      return false;
    } finally {
      setLoading(false);
    }
  }, [transactions, userId, ofxUploadId, categories]);

  const cancelReview = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const batch = writeBatch(db);
      const stagedTransRef = collection(
        db,
        `users/${userId}/staged_transactions`
      );
      const qStagedToDelete = query(
        stagedTransRef,
        where("ofxUploadId", "==", ofxUploadId)
      );
      const stagedSnapshotToDelete = await getDocs(qStagedToDelete);
      stagedSnapshotToDelete.docs.forEach((docToDelete) => {
        batch.delete(doc(stagedTransRef, docToDelete.id));
      });

      await batch.commit();

      setTransactions([]);
      setSelectedTransactionIds(new Set());
      return true;
    } catch (err) {
      console.error("Erro ao cancelar revisão OFX:", err);
      setError("Não foi possível cancelar o extrato. Tente novamente.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [userId, ofxUploadId]);

  return {
    transactions,
    categories,
    loading,
    error,
    selectedTransactionIds,
    updateTransactionCategory,
    addCategory,
    toggleSelectTransaction,
    toggleSelectAllTransactions,
    removeSelectedTransactions,
    confirmReview,
    cancelReview,
    suggestedCategoryForTransaction
  };
};

export default useOfxReviewData;
