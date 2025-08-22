//CSS
import styles from "./UserFinanceSumm.module.css";

//React
import { useMemo } from "react";

//Graphs
import  ResponsiveLineChart from "../Dashboard/ActualMonthBalance/Charts/ResponsiveLine"

//Hooks
import { FinancialHealth } from "../../hooks/userStats/useFinancialHealthStats";

const getMonthYearString = (date) => {
    if (!date) return null;
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

const UserFinanceSumm = ({ summary, loading, error }) => {
  if (loading) {
    return <p>Carregando resumo financeiro...</p>;
  }
  if (error) {
    return <p>Erro ao carregar dados financeiros: {error}</p>;
  }

  const {
    currentMonthBalance,
    currentMonthIncomes,
    currentMonthExpenses,
    previousMonthBalance,
    incomes,
    expenses,
    totalTransactions,
  } = summary || {};

   const { financialHealthData, financialHealthError, financialHealthLoading } = FinancialHealth(totalTransactions)
   

  if (currentMonthBalance === undefined || previousMonthBalance === undefined) {
    console.error(
      "UserFinanceSumm: Objeto 'summary' sem propriedades esperadas (totalBalance, totalIncome, totalDebts). Verifique o hook useUserFinancialData."
    );
    return (
      <p>
        Dados financeiros incompletos. Por favor, recarregue a página ou entre
        em contato com o suporte.
      </p>
    );
  }

  const monthlyAgregatedData = useMemo(() => {
    const data = {}

    if(!totalTransactions || totalTransactions.length === 0){
      return data;
    }

    totalTransactions.forEach(t => {
      const transactionDate = t.date?.toDate ? t.date.toDate() : new Date(t.date)
      const monthYear = getMonthYearString(transactionDate)

      if(!monthYear){
        console.warn("Não foi possível determinar mês/ano para a transação:", t)
        return
      }

      const amount = parseFloat(t.amount)

      if(isNaN(amount)){
        console.warn("Transação com valor inválido ignorada:", t)
        return
      }

      if(!data[monthYear]){
        data[monthYear] = {incomes: 0, expenses:0, balance:0}
      }

      if(t.type === "DEBIT"){
        data[monthYear].expenses += amount
        data[monthYear].balance -= amount
      }else{
        data[monthYear].incomes += amount
        data[monthYear].balance += amount
      }
    })
    return data
    
  }, [totalTransactions])  

  const evolutionGraphData = useMemo(() => {
    const expensesData = []
    const incomesData = []

    const sortedMonths = Object.keys(monthlyAgregatedData).sort()

    sortedMonths.forEach(monthYear => {
      const monthData = monthlyAgregatedData[monthYear]

      const [year, month] = monthYear.split('-')
      const formattedMonth = new Date(year, month -1).toLocaleDateString('pt-br', {month: 'short', year: 'numeric'})

      const xLabel= formattedMonth.replace(".", "")

      expensesData.push({
        x:xLabel,
        y: Math.abs(monthData.expenses)
      })
      incomesData.push({
        x: xLabel,
        y: monthData.incomes
      })
    })

    return [
      {
        id: "Receitas",
        data: incomesData,
        color: "#b6d7a8"
      },
      {
        id: "Gastos",
        data: expensesData,
        color: "#ea9999",
      },
    ]
  }, [monthlyAgregatedData])

  const balanceLineGraph = useMemo(() => {
    const balanceData = []
    const sortedMonths = Object.keys(monthlyAgregatedData).sort()

    sortedMonths.forEach(monthYear => {
      const monthData = monthlyAgregatedData[monthYear]

      const [year, month] = monthYear.split('-')
      const formattedMonth = new Date(year, month -1).toLocaleDateString('pt-br', {month: 'short', year: 'numeric'})

      const xLabel= formattedMonth.replace(".", "")

      balanceData.push({
        x: xLabel,
        y: monthData.balance
      })
})
      return [
        {
          id: "Saldo",
          data: balanceData,
          color: "#f9cb9c"
        }
      ]
  
  },[monthlyAgregatedData])

  let date = new Date();
  const year = date.getFullYear();
  const yearString = year.toString()
  const month = date.getMonth();


  const firsDayNextMont = new Date(year, month + 1, 1);
  const lastDayMonth = new Date(firsDayNextMont.getTime() - 86400);
  const timeDiff = Math.abs(lastDayMonth.getTime() - date.getTime());
  const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24));

  const currentYearFinancialStats = financialHealthData[yearString]

  let financialHealthIndex = "Não Disponível"
  let financialHealthPercentage = "N/A"

  if(currentYearFinancialStats){
    financialHealthIndex = currentYearFinancialStats.fhIndex
    financialHealthPercentage = currentYearFinancialStats.fhPercentage.toFixed(2)
  }else{
    financialHealthIndex = "Sem dados para o ano atual"
  }

  return (
    <div>
      <div className={styles.user_finance_header}>

        {financialHealthLoading && <p>Calculando sua saúde financeira...</p> || financialHealthError && <p>{financialHealthError}</p>|| financialHealthIndex === "ruim" || financialHealthIndex === "alerta" ? (<span>Sua saúde financeira este ano está <span style={{color: "red", fontWeight: "bold"}}>{financialHealthIndex}</span> - {financialHealthPercentage}%.</span>):(<span>Sua saúde financeira este ano está {financialHealthIndex} - {financialHealthPercentage}%.</span>)}         

        <span>Ainda temos {diffDays} dias até o final do mês</span>
      </div>
      <div className={styles.user_finance_summ}>
        <div className={styles.last_month}>
          <p>
            Mês passado seu saldo foi {" "}
            {summary.previousMonthBalance.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p>
            Entradas: {" "}
            {summary.previousMonthIncomes.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p>
            Gastos: {" "}
            {summary.previousMonthExpenses.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
        <div className={styles.actual_month}>
          <p>
            Este mês seu saldo está em {" "}
            {summary.currentMonthBalance.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p>
            Entradas: {" "}
            {summary.currentMonthIncomes.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p>
            Gastos:{" "}
            {summary.currentMonthExpenses.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>
      <div className={styles.user_charts}>
        <div className={styles.user_balance_chart}>
          <ResponsiveLineChart
           data = { balanceLineGraph }
           chartTitle="Evolução Mensal do Balanço"
           xAxisLegend="Mês"
           yAxisLegend="Valor (R$)"
           />
        </div>
        <div className={styles.user_history_chart}>
          <ResponsiveLineChart
           data = { evolutionGraphData }
           chartTitle="Evolução Mensal de Receitas e Gastos"
           xAxisLegend="Mês"
           yAxisLegend="Valor (R$)"
           />
        </div>
      </div>
    </div>
  );
};

export default UserFinanceSumm;
