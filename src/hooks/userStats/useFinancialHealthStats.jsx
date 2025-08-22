import { useState, useEffect } from "react";

const getYearString = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return `${d.getFullYear()}`;
};

const FinancialHealthThresholds = [
  { label: "ótima", threshold: 10 }, // Despesas <= 10% da renda
  { label: "muito boa", threshold: 25 }, // Despesas <= 25% da renda
  { label: "normal", threshold: 50 }, // Despesas <= 50% da renda
  { label: "alerta", threshold: 75 }, // Despesas <= 75% da renda
  { label: "ruim", threshold: Infinity }, // Despesas > 75% da renda (cobrindo até mesmo mais de 100%)
];

export const FinancialHealth = (totalTransactions) => {
  const [financialHealthError, setFinancialHealthError] = useState(null);
  const [financialHealthLoading, setFinancialHealthLoading] = useState(true);
  const [financialHealthData, setFinancialHealthData] = useState({});

  useEffect(() => {
    setFinancialHealthError(null);
    setFinancialHealthLoading(true);

    if (!totalTransactions || !Array.isArray(totalTransactions)) {
      setFinancialHealthError(
        "Não foram encontrados lançamebtos ou o formato está incorreto!"
      );
      setFinancialHealthLoading(false);
      setFinancialHealthData([]);
      return;
    }

    const calculatedData = {};

    totalTransactions.forEach((i) => {
      const transactionDate = i.date?.toDate
        ? i.date.toDate()
        : new Date(i.date);
      const year = getYearString(transactionDate);

      if (!year) {
        console.warn("Não foi possível determinar o ano da transação:", i);
        return;
      }

      const amount = parseFloat(i.amount);

      if (isNaN(amount)) {
        console.warn("Transação com valor inválido ignorada:", i);
        return;
      }

      if (!calculatedData[year]) {
        calculatedData[year] = { incomes: 0, expenses: 0 };
      }

      if (i.type === "DEBIT") {
        calculatedData[year].expenses += amount;
      } else {
        calculatedData[year].incomes += amount;
      }
    });

    Object.keys(calculatedData).forEach((year) => {
      const yearStats = calculatedData[year];
      const incomes = yearStats.incomes;
      const expenses = yearStats.expenses;

      let fhPercentage;
      if (incomes > 0) {
        fhPercentage = (expenses / incomes) * 100;
      } else {
        if (expenses > 0) {
          fhPercentage = Infinity;
        } else {
          fhPercentage = 0;
        }
      }
      yearStats.fhPercentage = fhPercentage;

      let fhIndex;

      if (fhPercentage === Infinity) {
        fhIndex = "Sem Renda";
      } else if (fhPercentage === 0) {
        fhIndex = "Sem Despesas";
      } else {
        for (const status of FinancialHealthThresholds) {
          if (fhPercentage < status.threshold) {
            fhIndex = status.label;
            break;
          }
        }
      }
      yearStats.fhIndex = fhIndex
    });

    setFinancialHealthData(calculatedData);
    setFinancialHealthLoading(false);
  }, [totalTransactions]);

  return {
    financialHealthData,
    financialHealthError,
    financialHealthLoading,
  };
};
