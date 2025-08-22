// UploadPage.jsx
// (Assumindo que está em alguma pasta como src/pages/UploadPage.jsx)

//React
import { useState } from "react";
import { useNavigate } from "react-router-dom"; // Importe useNavigate para redirecionamento

//Hooks
import useOfxUpload from "../../../hooks/entries/useOfxUpload";

//Context
import { useAuthValue } from "../../../context/AuthContext";

const UploadPage = ({ onUploadSuccess }) => {
  // Desestrutura o hook useOfxUpload
  const {
    uploadFile,
    progress,
    error,
    isUploading,
    isProcessing,
    ofxUploadId,
  } = useOfxUpload();

  // Desestrutura o contexto de autenticação
  const { user, loading: AuthContextLoading } = useAuthValue();

  // Hook para navegação programática
  const navigate = useNavigate();

  // Estado para mensagens específicas do componente
  const [specificMessage, setSpecificMessage] = useState(null);

  // Variáveis de conveniência para autenticação
  const isAuthenticated = !!user;
  const authLoading = AuthContextLoading;

  // Função para lidar com a seleção e upload do arquivo
  const handleFileChange = async (event) => {
    const selectedFile = event.target.files[0];
    setSpecificMessage(null); // Limpa mensagens anteriores

    if (!selectedFile) return; // Nenhuma ação se nenhum arquivo for selecionado

    // Verifica a autenticação antes de prosseguir
    if (!isAuthenticated || !user.uid) {
      console.error(
        "Erro: Usuário não autenticado ou UID não disponível ao tentar upload."
      );
      setSpecificMessage(
        "Erro: Você precisa estar logado para enviar arquivos."
      );
      return;
    }

    // Valida o tipo de arquivo
    if (
      selectedFile.type !== "application/x-ofx" &&
      selectedFile.type !== "text/ofx" &&
      !selectedFile.name.endsWith(".ofx")
    ) {
      setSpecificMessage("Erro: Por favor, selecione um arquivo OFX válido.");
      return;
    }

    try {
      // Chama a função de upload do hook, passando o arquivo e o usuário
      const result = await uploadFile(selectedFile, user);

      // Analisa o status retornado pela Cloud Function (via hook)
      if (result.status === "success") {
        // Se o processamento foi um sucesso e há um ID para revisão
        if (result.uploadBatchId && onUploadSuccess) {
          // Redireciona para a página de revisão
          onUploadSuccess(result.uploadBatchId);
        } else if (result.uploadBatchId) {
          navigate(`/review-transactions/${result.uploadBatchId}`);
          // Caso o status seja 'success' mas não haja ofxUploadId (não deveria acontecer se a CF estiver OK)
        } else {
          setSpecificMessage(
            "Upload bem-sucedido, mas sem ID de revisão. Verifique."
          );
        }
      } else {
        // Para outros status (e.g., 'no_transactions', 'all_exist')
        setSpecificMessage(result.message);
      }
    } catch (uploadOrProcessError) {
      // Captura erros que ocorreram no hook e exibe
      console.error(
        "Erro durante o upload ou processamento:",
        uploadOrProcessError
      );
      setSpecificMessage(
        uploadOrProcessError.message ||
          "Ocorreu um erro inesperado durante o upload."
      );
    }
  };

  // Mensagens de carregamento e autenticação
  if (authLoading) {
    return <p>Carregando autenticação...</p>;
  }

  if (!isAuthenticated) {
    return <p>Por favor, faça login para carregar os arquivos.</p>;
  }

  // Variável para desabilitar o input enquanto o processamento ocorre
  const isDisabled = authLoading || isUploading || isProcessing;

  return (
    <div>
      <h2>Upload Extrato OFX</h2>
      {/* O status de autenticação já é tratado acima */}
      {/* Input de arquivo - desabilitado durante upload/processamento */}
      {!isUploading && !isProcessing && (
        <input
          type="file"
          accept=".ofx" // Garante que o seletor de arquivos filtre por .ofx
          onChange={handleFileChange}
          disabled={isDisabled}
        />
      )}
      {/* Indicadores de progresso e status */}
      {isUploading && <p>Enviando arquivo: {progress.toFixed(2)}%</p>}
      {isProcessing && (
        <p>Processando extrato no servidor... Por favor, aguarde.</p>
      )}
      {/* Exibição de erros e mensagens específicas */}
      {error && (
        <p style={{ color: "red" }}>Erro do Processamento: {error}</p>
      )}{" "}
      {/* Erros do hook */}
      {/* Mensagens específicas do componente (ex: nenhum arquivo selecionado, ou status da CF) */}
      {!isUploading && !isProcessing && specificMessage && (
        <p style={{ color: "red" }}>{specificMessage}</p>
      )}
    </div>
  );
};

export default UploadPage;
