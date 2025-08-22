// hooks/useOfxUpload.js

import { useCallback, useState } from "react";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase/config";
import { getAuth } from "firebase/auth";

// ATENÇÃO: Substitua por sua URL real da Cloud Function processOfxFile
const CLOUD_FUNCTION_URL = "https://us-central1-uranusfirebase.cloudfunctions.net/processOfxFile";

const useOfxUpload = () => {
  const auth = getAuth(); // Chamada aqui fora do useCallback para evitar loop de dependência.

  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  // RENOMEADO de `ofxUploadId` para `uploadBatchId`
  const [uploadBatchId, setUploadBatchId] = useState(null);
  
  const uploadFile = useCallback(async (file, user) => {
    setIsUploading(true);
    setIsProcessing(false);
    setError(null);
    // RENOMEADO aqui também
    setUploadBatchId(null);
    setProgress(0);

    if (!user || !user.uid) {
      const authErrorMsg = "Usuário não autenticado ou UID não disponível."
      setError(authErrorMsg)
      setIsUploading(false)
      return Promise.reject({status: "error", message: authErrorMsg, type: "auth"})
    }

    const uniqueFileName = `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2,8)}`
    const storageRef = ref(storage, `temp_uploads/${user.uid}/${uniqueFileName}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    try {
      await new Promise((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const percentage =
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setProgress(percentage);
          },
          (uploadError) => {
            console.error("Erro no upload para o Storage:", uploadError)
            setError(uploadError.message)
            setIsUploading(false)
            reject({status: "error", message:uploadError.message, type: "storage_upload"})
          },
          () => {
            resolve();
          }
        );
      });

      setIsUploading(false);
      setIsProcessing(true);
      const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

      const idToken = await user.getIdToken();

      const response = await fetch(CLOUD_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ fileUrl: downloadURL }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || "Erro desconhecido na Cloud Function (OFX)."
        setError(errorMessage)
        setIsProcessing(false)
        return Promise.reject({status: "error", message: errorMessage, type: "cloud_function_http"})
      }
      
      // A Cloud Function agora retorna `uploadBatchId`
      if(data.status === "success"){
        // ATUALIZADO para `data.uploadBatchId`
        setUploadBatchId(data.uploadBatchId)
        setIsProcessing(false)
        console.log("DEBUG CLIENTE: OFX processado com sucesso. ID de revisão:", data.uploadBatchId)
        // ATUALIZADO para `uploadBatchId` no retorno da Promise
        return Promise.resolve({status: 'success', uploadBatchId: data.uploadBatchId, message: data.message})
      } else {
        setError(null)
        setIsProcessing(false)
        console.log(`DEBUG CLIENTE: Processamento OFX concluído com status: ${data.status}. Mensagem: ${data.message}`)
        // ATUALIZADO para `uploadBatchId: null` no retorno da Promise
        return Promise.resolve({status: data.status, message: data.message, uploadBatchId: null})
      }

    } catch (uploadOrProcessError) {
      console.error("Erro geral no upload ou processamento:", uploadOrProcessError)
      setError(uploadOrProcessError.message || "Erro desconhecido durante o upload ou processamento.")
      setIsUploading(false)
      setIsProcessing(false)
      return Promise.reject({status: "error", message: uploadOrProcessError.message || "Erro inesperado.", type: "general_catch"})
    }
  },[auth]); // Dependências do useCallback: 'auth' (storage não é mais usado diretamente dentro do useCallback)

  return {
    uploadFile,
    progress,
    error,
    isUploading,
    isProcessing,
    // RENOMEADO aqui no retorno
    uploadBatchId,
  };
};

export default useOfxUpload;