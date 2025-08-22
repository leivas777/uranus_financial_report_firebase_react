//CSS
import styles from "./ReviewTransactionsTable.module.css";

//Firebase
import { db } from "../../../firebase/config"

//Hooks
import {useReviewData} from "../../../hooks/entries/useReviewData";
import { useState, useEffect, useRef } from "react";
import  {applyCategorySuggestions } from "../../../hooks/entries/useApplyCategorySuggestions"

export const ReviewTransactionsTable = ({ ofxUploadId, userId, onReviewComplete }) => {
  const {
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
  } = useReviewData(ofxUploadId, userId);

  const suggestionsAppliedForOfxRef = useRef(false);

  useEffect(() => {
    suggestionsAppliedForOfxRef.current = false
  }, [ofxUploadId])

  useEffect(() => {
    if(!loading && transactions.length > 0 &&!suggestionsAppliedForOfxRef.current){
      console.log("Aplicando sugestões de categoria para transações...")
      applyCategorySuggestions(userId, transactions, updateTransactionCategory)
      suggestionsAppliedForOfxRef.current=true
    }
  }, [loading, transactions, userId, updateTransactionCategory])


  const [showNewCategoryInput, setShowNewCategoryInput] = useState({});
  const [newCategoryName, setNewCategoryName] = useState({});

  if (loading) {
    return <p>Carregando transações do extrato...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>Erro: {error}</p>;
  }

  if (transactions.length === 0 && !loading && !error) {
    return (
      <p>
        Nenhuma transação encontrada para revisão ou já foi confirmada/cancelada
      </p>
    );
  }

  const handleCategoryChange = (transactionId, e) => {
    const value = e.target.value;
    if (value === "_new_") {
      setShowNewCategoryInput((prev) => ({ ...prev, [transactionId]: true }));
      setNewCategoryName((prev) => ({ ...prev, [transactionId]: "" }));
    } else {
      setShowNewCategoryInput((prev) => ({ ...prev, [transactionId]: false }));
      updateTransactionCategory(transactionId, value);
    }
  };

  const handleNewCategoryInputChange = (transactionId, e) => {
    setNewCategoryName((prev) => ({
      ...prev,
      [transactionId]: e.target.value,
    }));
  };

  const handleNewCategoryAdd = async(transactionId) => {
    const name = newCategoryName[transactionId]?.trim();
    if (name) {
      const transaction = transactions.find((t) => t.id === transactionId)
      const type = transaction.type === "CREDIT" ? "Income": "Expense"
      if (await addCategory(name, type)) {
        updateTransactionCategory(transactionId, name);
        setShowNewCategoryInput((prev) => ({
          ...prev,
          [transactionId]: false,
        }));
        setNewCategoryName((prev) => ({ ...prev, [transactionId]: "" }));
      } else {
        alert("Categoria já existe ou nome inválido.");
      }
    }
  };

  const handleConfirm = async () => {
    const success = await confirmReview();
    if (success && onReviewComplete) {
      onReviewComplete();
    }
  };

  const handleCancel = async () => {
    const success = await cancelReview();
    if (success && onReviewComplete) {
      onReviewComplete();
      alert("Revisão cancelada. Transações temporárias removidas.");
    }
  };

  const areAllSelected =
    selectedTransactionIds.size === transactions.length &&
    transactions.length > 0;

  return (
    <div>
      <h3>Revisar Transações do Extrato</h3>
      <div>
        <button
          className={styles.buttonStyles}
          onClick={handleConfirm}
          disabled={loading || transactions.length === 0}
        >
          Confirmar Extrato ({transactions.length} transações)
        </button>
        <button onClick={handleCancel} disabled={loading}>
          Cancelar
        </button>
        <button
          className={styles.buttonStyles}
          onClick={removeSelectedTransactions}
          disabled={loading || selectedTransactionIds.size === 0}
        >
          Excluir Selecionadas ({selectedTransactionIds.size})
        </button>
      </div>
      <table className={styles.tableStyles}>
        <thead>
          <tr>
            <th className={styles.thTdStyles}>
              <input
                type="checkbox"
                checked={areAllSelected}
                onChange={toggleSelectAllTransactions}
                disabled={transactions.length === 0}
              />
            </th>
            <th className={styles.thTdStyles}>Data</th>
            <th className={styles.thTdStyles}>Descrição Original</th>
            <th className={styles.thTdStyles}>Valor</th>
            <th className={styles.thTdStyles}>Tipo</th>
            <th className={styles.thTdStyles}>Tag (Categoria)</th>
            <th className={styles.thTdStyles}>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr 
            key={transaction.id}
            className={transaction.existsInDb ? styles.existingTransactionRow : ''}
            >
              <td className={styles.thTdStyles}>
                <input
                  type="checkbox"
                  checked={selectedTransactionIds.has(transaction.id)}
                  onChange={() => toggleSelectTransaction(transaction.id)}
                />
              </td>
              <td className={styles.thTdStyles}>
                {transaction.date.toLocaleString("pt-BR", {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit'
                })}
              </td>
              <td className={styles.thTdStyles}>{transaction.processedDescription}</td>
              <td className={styles.thTdStyles}>
                {transaction.amount?.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }) || "R/$ 0,00"}
              </td>
              <td className={styles.thTdStyles}>
                {transaction.type === "DEBIT" ? "Despesa" : "Receita"}
              </td>
              <td className={styles.thTdStyles}>
                {showNewCategoryInput[transaction.id] ? (
                  <div>
                    <input
                      type="text"
                      value={newCategoryName[transaction.id] || ""}
                      onChange={(e) =>
                        handleNewCategoryInputChange(transaction.id, e)
                      }
                      placeholder="Nova Categoria"
                    />
                    <button
                      className={styles.buttonStyles}
                      onClick={() => handleNewCategoryAdd(transaction.id)}
                    >
                      Add
                    </button>
                    <button
                      className={styles.buttonStyles}
                      onClick={() =>
                        setShowNewCategoryInput((prev) => ({
                          ...prev,
                          [transaction.id]: false,
                        }))
                      }
                    >
                      X
                    </button>
                  </div>
                ) : (
                  <select
                    value={transaction.confirmedCategory || ""}
                    onChange={(e) => handleCategoryChange
                      (transaction.id, e)}
                    style={{ width: "100%" }}
                  >
                    <option value="">Selecione...</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="_new_">-- Nova Categoria --</option>
                  </select>
                )}
              </td>
              <td className={styles.thTdStyles}>
                {transaction.existsInDb ? "Existente" : "Nova"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
