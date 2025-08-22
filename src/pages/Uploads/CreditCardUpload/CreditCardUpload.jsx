//React
import { useState } from "react";

//Components
import CreditCardUploads from "../../../components/Entries/CreditCard/CreditCardUploads";
import CreditCardReviewTable from "../../../components/Entries/CreditCard/CreditCardReviewTable";

//Context
import { useAuthValue } from "../../../context/AuthContext";

const CreditCardUpload = () => {
  const { user, loading: authLoading } = useAuthValue();

  const userId = user.uid

  const [currentCreditCardUploadId, setCurrentCreditCardUploadId] =
    useState(null);

  const handleReviewComplete = (dataUploadID) => {
    setCurrentCreditCardUploadId(dataUploadID);
    console.log(currentCreditCardUploadId);
    alert("Revisão da fatura concluída com sucesso!");
  };

  const handleUploadSuccess = (batchId) => {
    setCurrentCreditCardUploadId(batchId);
    console.log("Upload de fatura concluído. Batch ID:", batchId);
  };

  if(authLoading){
    return <p>Carregando dados do usuário...</p>
  }

  if(!user){
    return <p>Você precisa estar logado para acessar esta funcionalidade</p>
  }

  return (
    <div>
      {currentCreditCardUploadId ? (
        <CreditCardReviewTable onReviewComplete={handleReviewComplete} uploadBatchId={currentCreditCardUploadId} userId={userId}/>
      ) : (
        <CreditCardUploads onUploadSuccess={handleUploadSuccess} />
      )}
    </div>
  );
};

export default CreditCardUpload;
