import { createContext, useContext, useMemo } from "react";
import useUserTransactions from "../hooks/entries/useUserTransactions";
import { useAuthValue } from "./AuthContext";

const FinancialContext = createContext()

const getCurrentMonthYear = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
}

export const FinancialDataProvider = ({children}) => {
    const { user } = useAuthValue()
    const { transactions, loading, error } = useUserTransactions(user)

    const processedFinancialData = useMemo(() => {
        if(!transactions || transactions.length === 0){
            return {
                currentMonthDebits: 0,
                currentMonthBalance: 0,
                previousMonthBalance: 0,
                incomes: [],
                expenses: [],
                currentMonthIncomes: 0,
                currentMonthExpenses: 0,
                previousMonthIncomes: 0,
                previousMonthExpenses:0,
            }
        }

        const today = new Date();
        const currentMonthYear  = "2025-06"
        const previousMonthYear = "2025-05"
        
        let currentMonthDebits = 0;
        let currentMonthBalance = 0;
        let previousMonthBalance = 0;
        let currentMonthIncomes = 0;
        let currentMonthExpenses = 0;
        let previousMonthIncomes = 0;
        let previousMonthExpenses = 0;

        const incomes = []
        const expenses = []
        const totalTransactions = []

        transactions.forEach(t => {
            if(t.confirmedCategory === "Investimento Automático (Resgate)" || t.confirmedCategory === "Investimento Automático (Aplicação)"){
                return;
            }
            const transactionDate = t.date?.toDate?t.date.toDate() : new Date (t.date)
            const transactionMonthYear = getCurrentMonthYear(transactionDate)
            const amount = parseFloat(t.amount)
            const transactionType = t.type

            if(isNaN(amount)){
                console.warn("Transação com valor inválido ignorada:", t)
                return
            }

            if(transactionType === "DEBIT"){
                expenses.push(t)
            }else{
                incomes.push(t)
            }
            totalTransactions.push(t)
            if(transactionMonthYear === currentMonthYear){

                if(transactionType === "DEBIT"){
                    currentMonthDebits += amount
                    currentMonthExpenses += amount
                    currentMonthBalance -= amount
                }else{
                    
                    currentMonthIncomes += amount
                    currentMonthBalance += amount
                }
            }
            if(transactionMonthYear === previousMonthYear){
                if(transactionType === 'DEBIT'){
                    previousMonthExpenses += amount
                    previousMonthBalance -= amount
                }else{
                    previousMonthIncomes += amount
                    previousMonthBalance += amount
                }
            }
        })

        return {
            currentMonthDebits: currentMonthDebits,
            currentMonthBalance: currentMonthBalance,
            previousMonthBalance: previousMonthBalance,
            incomes: incomes,
            expenses: expenses,
            totalTransactions: totalTransactions,
            currentMonthIncomes: currentMonthIncomes,
            currentMonthExpenses: currentMonthExpenses,
            previousMonthIncomes: previousMonthIncomes,
            previousMonthExpenses: previousMonthExpenses,
        }
    },[transactions])

    return (
        <FinancialContext.Provider value = {{ transactions, processedFinancialData, loading, error }}>
            {children}
        </FinancialContext.Provider>
    )
}
export const useFinancialData = () => {
    const context = useContext(FinancialContext)
    if(!context){
        throw new Error('useFinancialData must be used whitin a FinancialDataProvider')
    }
    return context
}

