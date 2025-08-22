import { useState, useEffect, useMemo, useCallback } from "react";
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
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { useAuthValue } from "../../context/AuthContext";
import { getAuth } from "firebase/auth";

const useUserTransactions = (user) => {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if(!user || user.id){
      setTransactions([])
      setLoading(false)
      setError("Usuário não autenticado ou UID não disponível para buscar transações.")
      return
    }

    const userId = user.uid
    setLoading(true)
    setError(null)

    let unsubscribe;

    try{
      const userCollectionRef = collection(db, `users/${userId}/transactions`)
      const q = query(userCollectionRef)

      unsubscribe = onSnapshot(
        q,
        (querySnapshot) => {
          const fetchedTransactions = querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
          }))
          setTransactions(fetchedTransactions)
          setLoading(false)
        },
        (err) => {
          console.error("Erro ao buscar transações em tempo real:", err)
          setError("Erro ao carregar transações. Tente novamente mais tarde.")
          setLoading(false)
        }
      )
      return () => {
        if(unsubscribe){
          unsubscribe()
        }
      }
    }catch(err){
      console.log("Erro na configuração inicial da busca de transações:", err)
      setError("Erro inesperado na configuração do sistema de transações.")
      setLoading(false)
    }
  }, [user])
  return { transactions, loading, error }
};

export default useUserTransactions;
