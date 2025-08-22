//CSS
import "react-datepicker/dist/react-datepicker.css";
import styles from "./ActualMonthBalance.module.css";

// Ajuste na ordem: Bootstrap primeiro, depois CoreUI, depois seu CSS local
import "bootstrap/dist/css/bootstrap.min.css";
import "@coreui/coreui/dist/css/coreui.min.css";

//React
import { useState, useMemo } from "react";

//Botstrap
import Carousel from "react-bootstrap/Carousel";
import Card from "react-bootstrap/Card";

// CoreUi
import { CProgress } from "@coreui/react";

//Charts
import ResponsivePieChart from "./Charts/ResponsivePie";

//React Date Picker
import DatePicker, { registerLocale, setDefaultLocale } from "react-datepicker";
import ptBR from "date-fns/locale/pt-BR";
registerLocale("ptBR", ptBR);

const getMonthYearString = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
};

const ActualMonthBalance = ({ transactions }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const handleDateChange = (date) => {
    setSelectedDate(date);
  };

  const { monthlyExpenses, monthlyIncomes, expensesPerCategoryChartData } =
    useMemo(() => {
      let expenses = 0;
      let incomes = 0;
      const tempExpensesCategory = {};

      const targetMonthYear = getMonthYearString(selectedDate);

      if (!transactions || transactions.length === 0 || !targetMonthYear) {
        return {
          monthlyExpenses: 0,
          monthlyIncomes: 0,
          expensesPerCategoryChartData: [],
        };
      }

      transactions.forEach((t) => {
        const transactionDate = t.date?.toDate
          ? t.date.toDate()
          : new Date(t.date);
        const transactionMonthYear = getMonthYearString(transactionDate);

        const amount = parseFloat(t.amount);
        const transactionType = t.type;
        const transactionCategory = t.confirmedCategory;

        if (transactionMonthYear === targetMonthYear) {
          if (transactionType === "DEBIT") {
            expenses += amount;
            if (!tempExpensesCategory[transactionCategory]) {
              tempExpensesCategory[transactionCategory] = 0;
            }
            tempExpensesCategory[transactionCategory] += amount;
          } else {
            incomes += amount;
          }
        }
      });

      const expensesPerCategoryChartData = Object.keys(
        tempExpensesCategory
      ).map((category) => ({
        id: category,
        value: tempExpensesCategory[category],
        label: category,
      }));

      return {
        monthlyExpenses: expenses,
        monthlyIncomes: incomes,
        expensesPerCategoryChartData: expensesPerCategoryChartData,
      };
    }, [transactions, selectedDate]);

    let balanceChartData = ""

    if(!monthlyExpenses && !monthlyIncomes){
      balanceChartData = ""
    }else{

      balanceChartData = [
      {
        id: "Gastos",
        value: Math.abs(monthlyExpenses),
        color: "#ea9999",
      },
      {
        id: "Recebimentos",
        value: monthlyIncomes,
        color: "#b6d7a8",
      },
    ];
    }


  return (
    <div className={styles.container}>
      <div className={styles.title}>
        <h3>Saldo Mensal</h3>
      </div>
      <div className={styles.data}>
        <div className={styles.datePicker}>
            <DatePicker
              onChange={handleDateChange}
              selected={selectedDate}
              dateFormat="MM/yyyy"
              showFullMonthYearPicker
              showMonthYearPicker
              showIcon
              locale={ptBR}
            />
        </div>
        <div className={styles.charts}>
          <div className={styles.left}>
            {balanceChartData.length === 0 ? (<p>Nenhum Dado</p>): (<ResponsivePieChart data={balanceChartData} />)}
            
          </div>
          <div className={styles.right}>
            {expensesPerCategoryChartData.length === 0 ? (<p>Nenhum Dado</p>):(<ResponsivePieChart data={expensesPerCategoryChartData} />)}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActualMonthBalance;
