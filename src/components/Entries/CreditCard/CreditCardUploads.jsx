//CSS
import styles from "./CreditCardUploads.module.css";

//React
import { useState } from "react";

//Router
import { Link } from "react-router-dom";

//Context
import { useAuthValue } from "../../../context/AuthContext";

//Firebase
import {getAuth} from 'firebase/auth'
import {ref, uploadBytes, getDownloadURL} from 'firebase/storage'
import {storage} from "../../../firebase/config"

const CreditCardUploads = ({ onUploadSuccess }) => {
  const { user, loading: AuthContextLoading } = useAuthValue();

  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedBank, setSelectedBank] = useState("_select_");
  const [specificMessage, setSpecificMessage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const isAuthenticated = !!user;
  const authLoading = AuthContextLoading;

  const handleBankChange = (event) => {
    const bank = event.target.value;
    if (bank === "_select_") {
      setSelectedBank("");
      setSpecificMessage("Por favor, selecione um banco válido")
      return;
    } else {
      setSpecificMessage(null);
      setSelectedBank(bank);
    }
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files[0];

    if (file) {
      setSelectedFile(file);
      setSpecificMessage(null);
    } else {
      setSelectedFile(null);
      setSpecificMessage("Erro: Nenhum arquivo selecionado.");
    }
  };

  const handleUploadFile = async (event) => {
    setIsUploading(true);
    setSpecificMessage(null);

    if (!selectedFile) {
      setSpecificMessage(
        "Erro: Você precisa selecionar um arquivo para fazer o upload"
      );
      setIsUploading(false);
      return;
    }

    if (!selectedBank) {
      setSpecificMessage(
        "Você deve informar o banco de origem da fatura que está fazendo upload"
      );
      setIsUploading(false)
      return
    }

    if (!isAuthenticated ||!user ||!user.uid) {
      setSpecificMessage(
        "Erro: Você precisa estar logado para enviar arquivos."
      );
      setIsUploading(false);
      return;
    }

    try{
      const storageRef = ref(storage, `credit_card_uploads/${user.uid}/${Date.now()}_${selectedFile.name}`)
      await uploadBytes(storageRef, selectedFile)
      const fileUrl = await getDownloadURL(storageRef)

      const fileNameParts = selectedFile.name.split('.')
      const fileExtension = fileNameParts[fileNameParts.length -1].toLowerCase()

      const currentUser = getAuth().currentUser
      if(!currentUser){
        throw new Error("Usuário não autenticado. Por favor, faça login novamente.")
      }
      const idToken = await currentUser.getIdToken()

      const response = await fetch('https://us-central1-uranusfirebase.cloudfunctions.net/processUploadedFile', {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          fileUrl: fileUrl,
          fileType: fileExtension,
          bank: selectedBank, 
          uploadType: 'credit_card_statement'
        }),
      });

      const data = await response.json()

      if(!response.ok || data.status === 'error'){
        throw new Error(data.message || 'Erro ao processar o arquivo no servidor.')
      }

      setSpecificMessage("Arquivo enviado e processado com sucesso!");
      setSelectedFile(null);
      setSelectedBank("_select_");

      if(onUploadSuccess){
        onUploadSuccess(data.uploadBatchId)
      }else{
        setSpecificMessage(data.message || "Processamento conluído. Nenhuma revisão necessária.")
      }
    }catch(error){
      console.error('Erro detalhado no upload/processamento:', error)
      setSpecificMessage(error.message || 'Erro desconhecido ao enviar e processar o arquivo.')
    }finally{
      setIsUploading(false)
    }
  };
  return (
    <div className={styles.body}>
      <div className={styles.top}>
        {authLoading && <p> Verificando status de autenticação...</p>}
        <h2>Upload Fatura Cartão de Crédito</h2>
        <p>Faça o upload da fatura do seu cartão de crédito em formato CSV, OFX, PDF ou XLS/XLSX!</p>
        {specificMessage && <p style={{ color: "red" }}>{specificMessage}</p>}
      </div>
      <div className={styles.inputs}>
        <form onSubmit={(e) => {e.preventDefault(); handleUploadFile(e)}}>
        <input type="file" accept=".ofx, .csv, application/pdf, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={handleFileInputChange} />
        <label>
          <span>Banco:</span>
          <select
          onChange={handleBankChange}
          value = {selectedBank}
          disabled={isUploading}
          >
            <option key="" value="_select_">
              Selecione o Banco
            </option>
            <option key="C6" value="C6">
              C6
            </option>
            <option key="BB" value="BB">
              BB
            </option>
          </select>
        </label>
        <button type="submit" className="btn btn-success" disabled={isUploading}>
          {isUploading ? "Enviando...": "Salvar"}
        </button>
        </form>
      </div>
      <div className={styles.btns}>
        <Link to="/dashboard">
          <button className="btn btn-danger" disabled={isUploading}>
            Cancelar
          </button>
        </Link>
      </div>
    </div>
  );
};

export default CreditCardUploads;
