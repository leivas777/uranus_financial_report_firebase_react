// hooks/entries/useReviewData.js

import { useEffect, useState, useCallback, useRef } from "react";
import {
  collection,
  query,
  where,
  getDocs, // <--- GARANTA QUE getDocs ESTÁ IMPORTADO
  onSnapshot,
  Timestamp,
  addDoc
} from "firebase/firestore";
import { db } from "../../firebase/config";

import { getAuth } from "firebase/auth";

import { applyCategorySuggestions } from "./useApplyCategorySuggestions";

const CONFIRM_PERSIST_CF_URL = "https://us-central1-uranusfirebase.cloudfunctions.net/confirmAndPersistTransactions";

export const useReviewData = (reviewBatchId, userId) => {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState(new Set());

  const auth = getAuth();

  const suggestionsAppliedRef = useRef(false);
  const updateTransactionCategoryRef = useRef();

  const updateTransactionCategory = useCallback((transactionId, newCategory) => {
    setTransactions((prevTransactions) =>
      prevTransactions.map((trn) =>
        trn.id === transactionId ? { ...trn, confirmedCategory: newCategory } : trn
      )
    );
  }, []);

  useEffect(() => {
    updateTransactionCategoryRef.current = updateTransactionCategory;
  }, [updateTransactionCategory]);

  useEffect(() => {
    suggestionsAppliedRef.current = false;
  }, [reviewBatchId]);

  // --- ALTERAÇÃO AQUI: USAR getDocs PARA TRANSAÇÕES ---
  useEffect(() => {
    const fetchTransactions = async () => {
      if (!userId || !reviewBatchId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setTransactions([]); // Limpa as transações antigas
      setSelectedTransactionIds(new Set());

      try {
        const q = query(
          collection(db, `users/${userId}/staged_transactions`),
          where('uploadBatchId', '==', reviewBatchId)
        );
        
        // --- CHAVE DA MUDANÇA: Usar getDocs em vez de onSnapshot ---
        const snapshot = await getDocs(q); 

        const fetchedTransactions = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            date: data.date?.toDate ? data.date.toDate() : new Date(),
            confirmedCategory: data.confirmedCategory || data.suggestedCategory || 'Outros',
          };
        });
        setTransactions(fetchedTransactions);
        setLoading(false);

        if (fetchedTransactions.length > 0 && !suggestionsAppliedRef.current) {
          console.log("Aplicando sugestões de categoria para transações...");
          if (updateTransactionCategoryRef.current) {
              applyCategorySuggestions(userId, fetchedTransactions, updateTransactionCategoryRef.current);
          } else {
              console.warn("updateTransactionCategoryRef.current não está disponível para aplicar sugestões.");
          }
          suggestionsAppliedRef.current = true;
        }
      } catch (err) {
        console.error("Erro ao carregar transações de revisão:", err);
        setError("Não foi possível carregar as transações para revisão.");
        setLoading(false);
      }
    };

    fetchTransactions(); // Chamar a função assíncrona para buscar dados

    // Não há retorno de unsubscribe para esta parte, pois getDocs é uma busca única.
    // O unsubscribeCategories (para categorias) ainda será retornado pelo useEffect das categorias.
  }, [userId, reviewBatchId]); // Dependências do useEffect para buscar transações

  // --- ESTE useEffect PARA CATEGORIAS PODE PERMANECER COM onSnapshot ---
  useEffect(() => {
    if (!userId) return;

    const unsubscribeCategories = onSnapshot(collection(db, `users/${userId}/categories`),
      async (userCategoriesSnapshot) => {
        let combinedCategories = new Set();

        try {
          const globalCategoriesRef = collection(db, "globalCategories");
          const globalCategoriesSnapshot = await getDocs(globalCategoriesRef); 
          if (!globalCategoriesSnapshot.empty) {
            globalCategoriesSnapshot.docs.forEach((doc) => {
              const categoryName = doc.data().name;
              if (categoryName) combinedCategories.add(categoryName);
            });
          } else {
            console.warn("Nenhuma categoria global encontrada.");
          }
        } catch (globalErr) {
          console.warn("Erro ao buscar categorias globais:", globalErr);
        }

        userCategoriesSnapshot.docs.forEach((doc) => {
          const categoryName = doc.data().name;
          if (categoryName) combinedCategories.add(categoryName);
        });

        const sortedCategories = Array.from(combinedCategories).sort();
        setCategories(sortedCategories);
      },
      (err) => {
        console.error("Erro ao carregar categorias:", err);
      }
    );

    return () => {
      unsubscribeCategories();
    };
  }, [userId]); // Dependências do useEffect para categorias


  const addCategory = useCallback(async (newCategoryName, type) => {
    if (newCategoryName && typeof newCategoryName === "string" && !categories.includes(newCategoryName)) {
      try {
        const catRef = collection(db, `users/${userId}/categories`);
        await addDoc(catRef, {
          name: newCategoryName,
          type,
          isCustom: true
        });
        // Não é necessário setar categories aqui, o onSnapshot acima já vai capturar a mudança
        console.log(`Categoria "${newCategoryName}" criada com sucesso no Firestore.`);
        return true;
      } catch (err) {
        console.error(`Erro ao criar a categoria "${newCategoryName}":`, err);
        return false;
      }
    }
    return false;
  }, [categories, userId]);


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

  const toggleSelectAllTransactions = useCallback(() => {
    if (selectedTransactionIds.size === transactions.length && transactions.length > 0) {
      setSelectedTransactionIds(new Set());
    } else {
      setSelectedTransactionIds(new Set(transactions.map((t) => t.id)));
    }
  }, [selectedTransactionIds, transactions]);

  const removeSelectedTransactions = useCallback(() => {
    setTransactions((prev) =>
      prev.filter((t) => !selectedTransactionIds.has(t.id))
    );
    setSelectedTransactionIds(new Set());
  }, [selectedTransactionIds]);

  const confirmReview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const transactionsToSend = transactions.filter(t => t.id);

      const response = await fetch(CONFIRM_PERSIST_CF_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          userId: userId,
          uploadBatchId: reviewBatchId,
          action: 'confirm',
          transactions: transactionsToSend.map(t => ({
            ...t,
            date: t.date instanceof Date ? t.date.toISOString() : t.date,
            id: undefined, existsInDb: undefined, existingDocId: undefined, currentCategoryInDb: undefined
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') { throw new Error(data.message || "Erro ao confirmar transações."); }
      setLoading(false);
      setTransactions([]); setSelectedTransactionIds(new Set());
      return true;
    } catch (err) {
      console.error("Erro na confirmação da revisão:", err);
      setError(err.message || "Não foi possível confirmar a revisão.");
      setLoading(false); return false;
    }
  }, [userId, reviewBatchId, transactions, auth]);

  const cancelReview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch(CONFIRM_PERSIST_CF_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          userId: userId,
          uploadBatchId: reviewBatchId,
          action: 'cancel'
        }),
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') { throw new Error(data.message || "Erro ao cancelar revisão."); }
      setLoading(false);
      setTransactions([]); setSelectedTransactionIds(new Set());
      return true;
    } catch (err) {
      console.error("Erro no cancelamento da revisão:", err);
      setError(err.message || "Não foi possível cancelar a revisão.");
      setLoading(false); return false;
    }
  }, [userId, reviewBatchId, auth]);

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
  };
};