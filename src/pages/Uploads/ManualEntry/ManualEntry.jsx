//CSS
import styles from "./ManualEntry.module.css";

//Components
import DashboardNav from "../../../components/DashboardNav/DashboardNav";

//Hooks
import { useEffect, useState } from "react";
import { useAuthValue } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useInsertDocument } from "../../../hooks/entries/useInsertEntry";
import { useCategories } from "../../../hooks/entries/useCategories";

const ManualEntry = () => {
  const [description, setDescription] = useState("");
  const [type, setType] = useState("DEBIT");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");

  const { user } = useAuthValue();
  const userId = user.uid;


  const { categories,  error: categoriesError, loading: categoriesLoading } = useCategories();

  const { insertDocument, response } = useInsertDocument(
    `users/${userId}/transactions`
  );

  const navigate = useNavigate();

  useEffect(() => {
    const today = new Date();

    const formattedDate = today.toISOString().split("T")[0];
    setDate(formattedDate);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormError("");

    let errors = [];

    const parsedAmount = Number(amount);

    const parsedDate = date ? new Date(date) : null;
    if (!description.trim()) errors.push("A descrição é obrigatória!");
    if (!type.trim()) errors.push("O tipo de transação é obrigatório!");
    if (!category.trim()) errors.push("A tag é obrigatória!");

    if (!date) {
      errors.push("A data e obrigatória!");
    } else if (!parsedDate || isNaN(parsedDate.getTime())) {
      errors.push("O formato da data é inválido!");
    }

    if (amount === "") {
      errors.push("O valor é obrigatório!");
    } else if (isNaN(parsedAmount)) {
      errors.push("O valor deve ser uma número válido!");
    } else if (parsedAmount <= 0) {
      errors.push("O valor deve ser um número positivo!");
    }

    if (!user || !user.uid) {
      errors.push("Usuário não autenticado. Tente fazer login novamente!");
    }

    if (errors.length > 0) {
      setFormError(errors.join(" "));
      return;
    }

    const formData = {
      description,
      transaction,
      type,
      date,
      category,
      amount,
      uid: user.uid,
    };

    await insertDocument(formData);

    if (!response.error && !response.loading) {
      setDescription("");
      setTransaction("DEBIT");
      setType("");
      setCategory("");
      setAmount("");
      setDate(new Date().toISOString().split("T")[0])
      navigate("/dashboard");
    }

    
  };

  return (
    <div>
      <div className={styles.top}>
        <div className={styles.navbar}>
          <DashboardNav />
        </div>
      </div>
      <div className={styles.form_container}>
        <h1>Cadastro manual de entradas</h1>
        <p>
          Cadastre aqui os seus gastos ou entradas que não passaram pelo seu
          extrato ou cartão de crédito
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <label>
            <span>Descrição:</span>
            <input
              type="text"
              name="description"
              placeholder="Descrição do gasto/receita"
              onChange={(e) => setDescription(e.target.value)}
              value={description}
            />
          </label>
          <div className={styles.form_middle}>
            <label>
              <span>Tipo de Transação:</span>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Selecione o Tipo</option>
                <option value="DEBIT">Débito</option>
                <option value="CREDIT">Crédito</option>
              </select>
            </label>
            <label>
              <span>Data:</span>
              <input
                className={styles.date}
                type="date"
                name="date"
                onChange={(e) => setDate(e.target.value)}
                value={date}
              />
            </label>
            <label>
              <span>Categoria:</span>
              <select
                onChange={(e) => setCategory(e.target.value)}
                value={category}
              >
                <option value=''>Selecione uma categoria</option>
                {categoriesLoading && (
                  <option disabled>Carregando categorias...</option>
                )}
                {categoriesError && (
                  <option disabled>{categoriesError}</option>
                )}
                {!categoriesLoading && !categoriesError && categories && categories.length > 0 && (
                  categories.map((cat) => (
                    <option key={cat.id}
                    value={cat.name}>{cat.name} {cat.isUserSpecific && "(Minha)"}</option>
                  ))
                )}
                {!categoriesLoading && !categoriesError &&(!categories || categories.length ===0) && (
                  <option disabled>Nenhuma categoria encontrada.</option>
                )}
                <option value="_new_">-- Nova Categoria --</option>
              </select>
            </label>
          </div>
          <div className={styles.form_bottom}>
            <label>
              <span>Valor:</span>
              <input
                className={styles.amount}
                type="number"
                name="amount"
                onChange={(e) => setAmount(e.target.value)}
                value={amount}
              />
            </label>
          </div>
          <div className={styles.btn_container}>
            {!response.loading && (
              <button className="btn btn-dark">Salvar</button>
            )}
            {response.loading && (
              <button className="btn" disabled>
                Aguarde...
              </button>
            )}
            {response.error && <p className="error">{response.error}</p>}
            {formError && <p className="error">{formError}</p>}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ManualEntry;
