//React
import { useMemo } from "react"

//CSS
import styles from "./LatestExpenses.module.css";

//Boostrap
import Table from "react-bootstrap/Table";

const LatestExpenses = ({ userFinancialData, loading, error }) => {

  function capitalizeFirstLetter(val){
    return String(val).charAt(0).toUpperCase() + String(val).slice(1)
  }

  function capitalizeWords(val){
    const words = val.split(' ')
    const capitalizedWords = words.map(word => {
      if(word.length === 0){
        return '';
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    return capitalizedWords.join(' ')
  }

  const sortedAndSlicedTransactions = useMemo(() => {
    if(!userFinancialData || userFinancialData.length === 0){
      return []
    }

    const sorted = [...userFinancialData].sort((a,b) => {
      const dateA = a.date?.toDate?a.date.toDate() : new Date(a.date)
      const dateB = b.date?.toDate?b.date.toDate(): new Date(b.date)
      return dateB.getTime() - dateA.getTime()
    })

    return sorted.slice(0,5)
  }, [userFinancialData])

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Últimos Lançamentos</h3>
      <div className={styles.table}>
        {userFinancialData && userFinancialData.length === 0 ?(
          <p>Não foram encontrados lançamentos para você ainda</p>
        ): (        
        <Table striped hover>
          <thead className="align-middle">
            <tr>
              <th>#</th>
              <th>Data:</th>
              <th>Origem:</th>
              <th>Banco:</th>
              <th>Lançamento:</th>
              <th>Descrição:</th>
              <th>Valor (R$):</th>
              <th>Categoria:</th>
            </tr>
          </thead>
          <tbody className="align-middle">
          {sortedAndSlicedTransactions.map((entry, index) =>
            <tr key={index}>
              <th>{index}</th>
              <th>{entry.date ? (entry.date.toDate ? entry.date.toDate().toLocaleDateString('pt-BR'):new Date(entry.date).toLocaleDateString("pt-BR")): 'N/A'}</th>
              <th>{entry.source === "ofx" ? "Extrato Bancário": 'Entrada Manual'}</th>
              <th>{!entry.source ? "Dinheiro": entry.bankAccountInfo.bankId === "1" ? "Banco do Brasil": "Dinheiro"}</th>
              <th>{entry.type === "CREDIT "? "Crédito" : "Débito" }</th>
              <th>{entry.processedDescription ? (capitalizeWords(entry.processedDescription)): 'N/A'}</th>
              <th>{entry.amount ? entry.amount.toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }) : "N/A"}</th>
              <th>{entry.confirmedCategory ? (capitalizeFirstLetter(entry.confirmedCategory)): 'N/A'}</th>
              <th></th>
            </tr>
          )}
          </tbody>
          <tfoot></tfoot>
        </Table>
      )}

      </div>
    </div>
  );
};

export default LatestExpenses;
