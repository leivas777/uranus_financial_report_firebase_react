//Importações Gerais
import { Link } from "react-router-dom";

//CSS
import styles from "./UserHome.module.css"

//Hooks
import UserStats from "../../components/UserStats/UserStats"
import UserFinanceSumm from "../../components/UserFinanceSumm/UserFinanceSumm"
import { useUserFinancialData } from "../../hooks/entries/useUserFinancialData"

//Context
import { useAuthValue } from "../../context/AuthContext"
import { useFinancialData } from "../../context/FinancialCOntext";


const UserHome = () => {

  const {user, loading: authLoading} = useAuthValue()
    
  const { data: userFinancialData, loading: financialDataLoading, error: financialDataError} = useUserFinancialData()

  const {transaction, processedFinancialData, loading: financialLoading, error: financialError} = useFinancialData(); 

  const summary = processedFinancialData

  const {
    currentMonthDebits,
    currentMonthBalance,
    previousMonthBalance,
    incomes,
    expenses,
    totalTransactions,
    currentMonthIncomes,
    currentMonthExpenses,
    previousMonthIncomes,
    previousMonthExpenses,
  } = summary;

  

  if(authLoading || financialDataLoading){
    return <p>Carregando dados financeiros e transações...</p> }

  if(financialDataError){
    return (
      <div>
        {financialDataError && <p>Erro ao carregar dados financeiros: { financialDataError}</p>}
      </div>
    )
  }


  return (
    <div className={styles.user_home}>
      <h1>Resumo das suas finanças</h1>
      <UserStats/>
      <UserFinanceSumm summary={ summary || {} } loading={ financialDataLoading } error={ financialDataError }/>
      <div className={styles.link}>
        <Link to='/planning'>Vamos melhorar sua saúde financeira?</Link>
      </div>
    </div>
  );
}

export default UserHome