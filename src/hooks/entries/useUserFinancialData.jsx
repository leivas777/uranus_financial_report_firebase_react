import { useState, useEffect, useMemo } from "react";
import { db } from "../../firebase/config";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
} from "firebase/firestore";
import { useAuthValue } from "../../context/AuthContext";
import { getAuth } from "firebase/auth";

export const useUserFinancialData = () => {
  const auth = getAuth();
  
  const { user } = useAuthValue();

  const uid = user ? user.uid : null;

  const [bankSlips, setBankSlips] = useState([]);
  const [creditCard, setCreditCard] = useState([]);
  const [manualEntry, setManualEntry] = useState([]);

  const [isBankSlipsLoaded, setIsBankSlipsLoaded] = useState(false);
  const [isCreditCardLoaded, setIsCreditCardLoaded] = useState(false);
  const [isManualEntryLoaded, setIsManualEntryLoaded] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!uid) {
      setBankSlips([]);
      setCreditCard([]);
      setManualEntry([]);
      setIsBankSlipsLoaded([]);
      setIsCreditCardLoaded([]);
      setIsManualEntryLoaded([]);
      setLoading(false);
      setError("Usuário não autenticado. Por favor, faça login!");
      return;
    }

    setLoading(true);
    setError(null);

    setIsBankSlipsLoaded(false);
    setIsCreditCardLoaded(false);
    setIsManualEntryLoaded(false);

    const unsubscribers = [];

    try {
      const qBankSlips = query(
        collection(db, "entries"),
        where("uid", "==", uid),
        orderBy("date", "desc")
      );
      unsubscribers.push(
        onSnapshot(
          qBankSlips,
          (snapshot) => {
            setBankSlips(
              snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
            );
            setIsBankSlipsLoaded(true);
          },
          (err) => {
            console.error(
              "Erro ao buscar transações do Extrato Bancário:",
              err
            );
            setError((prev) =>
              prev
                ? `${prev}:Erro Extrato Bancário: ${err.message}`
                : `Erro ao carregar as transações do Extrato Bancário: ${err.message}`
            );
            setIsBankSlipsLoaded(true);
          }
        )
      );

      const qCreditCard = query(
        collection(db, "creditCardEntries"),
        where("uid", "==", uid),
        orderBy("date", "desc")
      );
      unsubscribers.push(
        onSnapshot(
          qCreditCard,
          (snapshot) => {
            setCreditCard(
              snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
            );
            setIsCreditCardLoaded(true);
          },
          (err) => {
            console.error(
              "Erro ao buscar transações do Cartão de Crédito:",
              err
            );
            setError((prev) =>
              prev
                ? `${prev}:Erro Cartão de Crédito: ${err.message}`
                : `Erro ao carregar as transações do Cartão de Crédito: ${err.message}`
            );
            setIsCreditCardLoaded(true);
          }
        )
      );

      const qManualEntries = query(
        collection(db, "manualEntry"),
        where("uid", "==", uid),
        orderBy("date", "desc")
      );
      unsubscribers.push(
        onSnapshot(
          qManualEntries,
          (snapshot) => {
            setManualEntry(
              snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
            );
            setIsManualEntryLoaded(true);
          },
          (err) => {
            console.error("Erro ao buscar Transações Manuais:", err);
            setError((prev) =>
              prev
                ? `${prev}:Erro Transações Manuais: ${err.message}`
                : `Erro ao carregar as Transações Manuais: ${err.message}`
            );
            setIsManualEntryLoaded(true);
          }
        )
      );
    } catch (initialError) {
      console.error(
        "Erro na configuração inicial dos listeners Firebase.",
        initialError
      );
      setError(`Falha na configuração dos dados: ${initialError.message}`);
      setLoading(false);
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [uid]);

  useEffect(() => {
    if (isBankSlipsLoaded && isCreditCardLoaded && isManualEntryLoaded) {
      setLoading(false);
    }
  }, [isBankSlipsLoaded, isCreditCardLoaded, isManualEntryLoaded]);

  const consolidatedFinancialData = useMemo(() => {
    if (loading || error) {
      return {
        allEntries: [],
        summary: [],
      };
    }

    const normalizeEntry = (item, originText) => {
      let dateObj = null;
      if (item.date && typeof item.date.toDate === "function") {
        try{
          const tempDate = item.date.toDate();

          if(!isNaN(tempDate.getTime())){
            dateObj = tempDate
          }else{
            console.warn(`[normalizeEntry] Timestamp resultou em Invalid Date para itemID: ${item.id}`, item.date);
          }
        }catch(e){
          console.error("Erro ao converte Timesstamp para Date:", e, item.date)
        }
      } else if (typeof item.date === "string" && item.date.trim()!=='') {
          const tempDate = new Date(item.date);
                // Verifica se a data parseada da string é válida
                if (!isNaN(tempDate.getTime())) {
                    dateObj = tempDate;
                } else {
                    // Loga a string de data problemática para depuração
                    console.warn(`[normalizeEntry] String de data inválida encontrada: "${item.date}" para item ID: ${item.id}`);
                }
      }

      const numericAmount =
        typeof item.amount === "string" ? parseFloat(item.amount) : item.amount;

      return {
        ...item,
        date: dateObj,
        amount: numericAmount,
        origin: originText,
      };
    };
    const processedEntries = bankSlips.map((item) =>
      normalizeEntry(item, "Conta Corrente")
    );
    const processedCreditCardEntries = creditCard.map((item) =>
      normalizeEntry(item, "Fatura Cartão")
    );
    const processedManualEntries = manualEntry.map((item) =>
      normalizeEntry(item, "Entrada Manual")
    );

    let allFinancialEntries = [
      ...processedEntries,
      ...processedCreditCardEntries,
      ...processedManualEntries,
    ];

    allFinancialEntries.sort((a, b) => {
      const dateA = a.date ? a.date.getTime() : 0;
      const dateB = b.date ? b.date.getTime() : 0;
      return dateB - dateA;
    });

    const allFinancialEntriesWithIndex = allFinancialEntries.map((item, index) => ({
      ...item,
      index:index + 1,
    }))

    const totalDebit = allFinancialEntries.reduce((acc, entry) => {
      if (entry.entry === "d") {
        return acc + entry.amount;
      }
      return acc;
    }, 0);

    const totalCredit = allFinancialEntries.reduce((acc, entry) => {
      if (entry.entry === "c") {
        return acc + entry.amount;
      }
      return acc;
    }, 0);

    const totalBalance = allFinancialEntries.reduce((acc, entry) => {
      if (entry.entry === "d") {
        return acc - entry.amount;
      } else if (entry.entry === "c") {
        return acc + entry.amount;
      }
      return acc;
    }, 0);

    return {
      allEntries: allFinancialEntriesWithIndex,
      summary: {
        totalBalance,
        totalCredit,
        totalDebit,
        totalTransactions: allFinancialEntries.length,
      },
    };
  }, [bankSlips, creditCard, manualEntry, loading, error]);

  return { data: consolidatedFinancialData, loading, error };
};
