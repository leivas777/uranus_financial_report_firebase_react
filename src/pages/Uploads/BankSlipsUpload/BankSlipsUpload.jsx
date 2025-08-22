import styles from "./BankSlipsUpload.module.css";

//Components
import UploadPage from "../../../components/Entries/OFX/UploadPage";
import { ReviewTransactionsTable } from "../../../components/Entries/OFX/ReviewTransactionsTable";
import { useAuthValue } from "../../../context/AuthContext";
import { useState } from "react";

const BankSlipsEntry = () => {
  const { user, loading: authLoading } = useAuthValue();

  const [currentOfxUploadId, setCurrentOfxUploadId] = useState(null);

  const handleUploadSucess = (ofxId) => {
    setCurrentOfxUploadId(ofxId);
  };

  const handleReviewComplete = () => {
    setCurrentOfxUploadId(null);
    alert("Revisão do extrato concluída com sucesso!");
  };

  if (authLoading) {
    return <p> Carregando dados do usuário...</p>;
  }

  if (!user) {
    return <p>Você precisa estar logado para acessar esta funcionalidade.</p>;
  }

  return (
    <div className={styles.bankSlipsUploadContainer}>
      <h1>Upload e revisão de Extratos Bancários</h1>

      {currentOfxUploadId ? (
        <ReviewTransactionsTable
          ofxUploadId={currentOfxUploadId}
          userId={user.uid}
          onReviewComplete={handleReviewComplete}
        />
      ) : (
        <UploadPage onUploadSuccess={handleUploadSucess} />
      )}
    </div>
  );
};

export default BankSlipsEntry;
