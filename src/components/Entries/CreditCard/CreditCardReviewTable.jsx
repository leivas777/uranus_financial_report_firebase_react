//CSS
import styles from "./CreditCardUploads.module.css";

//React
import { useState, useEffect } from "react";

//Firestore
import { db } from "../../../firebase/config";
import { collection, query, where, getDocs } from "firebase/firestore";

//Hooks
import { useCategories } from "../../../hooks/entries/useCategories";

//Context
import { getAuth } from 'firebase/auth'; 

const CreditCardReviewTable = ({ uploadBatchId, onReviewComplete, userId }) => {
  
  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const [isConfirming, setIsConfirming] = useState(false);

  const {categories, error: categoriesError, loading: categoriesLoading} = useCategories();


  useEffect(() => {
    if (!userId || !uploadBatchId) {
      setLoading(false);

      if (!uploadBatchId) {
        setTransactions([]);
      }
      return;
    }

    const fetchStagedTransactions = async () => {
      setLoading(true);
      setError(null);
      setTransactions([]);

      try {
        const stagedTransRef = collection(
          db,
          `users/${userId}/staged_transactions`
        );

        const q = query(
          stagedTransRef,
          where("uploadBatchId", "==", uploadBatchId)
        );

        const querySnapshot = await getDocs(q);

        const fetchedTransactions = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setTransactions(fetchedTransactions);

        console.log(
          `Transações buscadas para revisão: ${fetchedTransactions.length}`
        );
      } catch (error) {
        console.error(
          "Erro ao buscar transações em staged_transactions:",
          error
        );
        setError(
          "Não foi possível carregar as transações para revisão. Tente novamente."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStagedTransactions();
  }, [userId, uploadBatchId]);

  const handleConfirm = async () => {
    if(!userId || !uploadBatchId){
      alert("Erro: informações incompletas para confirmar transações")
      return;
    }

    setIsConfirming(true)
    try{
      const currentUser = getAuth().currentUser
      if(!currentUser){
        throw new Error('Usuário não autenticado.')
      }
      const idToken = await currentUser.getIdToken()

      const cloudFunctionUrl = 'https://confirmandpersisttransactions-3sppowdana-uc.a.run.app'

      const response = await fetch(cloudFunctionUrl, {
        method: 'POST',
        headers:{
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          userId: userId,
          uploadBatchId: uploadBatchId,
          action: 'confirm'
        })
      })
      const result = await response.json()

      if(!response.ok){
        throw new Error(result.message || 'Erro na resposta da Cloud Function')
      }

      if(result.status === 'success'){
        alert(result.message)
        onReviewComplete()
      }else{
        alert(`Falha ao confirmar transações: ${result.message}` || 'Erro desconhecido.')
        console.error(`Resultado da função da confirmação:`, result)
      }
    }catch(err){
      console.error('Erro ao chamar a Cloud Function da confirmação:', err)
      alert(`Erro ao confirmar transações: ${err.message}`)
    }finally{
      setIsConfirming(false)
    }
  };

  const handleCategoryChange = (transactionId, newCategory) => {
    setTransactions(prevTransactions =>
      prevTransactions.map(trans =>
        trans.id === transactionId
        ?{...trans, confirmedCategory: newCategory}
        :trans
      )
    )
  }

  return (
    <div className={styles.body}>
      <div className={styles.top}>
        <h3>Revisar Transações da Fatura do Cartão</h3>
      </div>
      <div className={styles.btns}>
        <button
          onClick={handleConfirm}
          className="btn btn-success"
          style={{ width: "fit-content" }}
          disabled={transactions.length === 0 || isConfirming}
        >
          Confirmar Transações
        </button>
        <button className="btn btn-danger" style={{ width: "fit-content" }}>
          Cancelar Envio
        </button>

        <button
          className="btn btn-warning text-nowrap"
          style={{ width: "fit-content" }}
        >
          Excluir Selecionadas
        </button>
      </div>
      <table className={styles.tableStyles}>
        <thead>
          <tr>
            <th className={styles.thTdStyles}>
              <input type="checkbox" />
            </th>
            <th className={styles.thTdStyles}>Data</th>
            <th className={styles.thTdStyles}>Descrição Original</th>
            <th className={styles.thTdStyles}>Valor</th>
            <th className={styles.thTdStyles}>Tipo</th>
            <th className={styles.thTdStyles}>Categoria Sugerida</th>
            <th className={styles.thTdStyles}>Categoria Selecionada</th>
            <th className={styles.thTdStyles}>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td className={styles.thTdStyles}>
                <input type="checkbox" />
              </td>
              <td className={styles.thTdStyles}>
                {transaction.date &&
                  new Date(
                    transaction.date.seconds * 1000
                  ).toLocaleDateString()}
              </td>
              <td className={styles.thTdStyles}>
                {transaction.rawDescription}
              </td>
              <td className={styles.thTdStyles}>
                R$ {transaction.amount.toFixed(2)}
              </td>
              <td className={styles.thTdStyles}>{transaction.type}</td>
              <td className={styles.thTdStyles}>
                {transaction.suggestedCategory}
              </td>
              <td className={styles.thTdStyles}>
                <select
                value={transaction.suggestedCategory || ""}
                onChange={(e) => {handleCategoryChange
                  (transaction.id, e.target.value)
                }}>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </td>
              <td className={styles.thTdStyles}>{transaction.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CreditCardReviewTable;
