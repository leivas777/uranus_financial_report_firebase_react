//CSS
import styles from "./Dashboard.module.css";

//Components
import DashboardNav from "../../components/DashboardNav/DashboardNav";
import LatestExpenses from "../../components/Dashboard/LatestExpenses/LatestExpenses";
import ActualMonthBalance from "../../components/Dashboard/ActualMonthBalance/ActualMonthBalance";

//Hooks
import { useUserFinancialData } from "../../hooks/entries/useUserFinancialData"

//Context

import { useFinancialData } from "../../context/FinancialCOntext";
const Dashboard = () => {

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

  const { data: userFinancialData, loading, error} = useUserFinancialData()

  return (
    <div className={styles.top}>
      <div className={styles.navbar}>
        <DashboardNav />
      </div>
      <div className={styles.top_container}>
        <div className={styles.top}>
          <LatestExpenses userFinancialData={totalTransactions} loading={loading} error={error}/>
        </div>
        <div className={styles.middle}>
          <ActualMonthBalance transactions={summary.totalTransactions}/>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
