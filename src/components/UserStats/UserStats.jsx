//Hooks
import { useAuthValue } from "../../context/AuthContext";

//CSS
import styles from "./UserStats.module.css";

const UserStats = () => {
  const { user } = useAuthValue();
  const uid = user.uid;
  const userName = user.displayName;
  let date = new Date();
  let dateBRL = date.toLocaleDateString("pt-BR");

  return (
    <div className={styles.user_home_header}>
      <div className={styles.user_home_data}>
        <span>Olá, {userName}!</span>
        <span>Hoje é dia {dateBRL}</span>
      </div>
      <div className={styles.user_home_data}>
        <span>Seu plano atual é {"Plano"}</span>
        <span>Ele é atualizado no dia {"Reset Day"}</span>
      </div>
    </div>
  );
};

export default UserStats;
