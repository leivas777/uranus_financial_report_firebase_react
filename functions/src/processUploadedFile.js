// functions/src/processUploadedFile.js
import { https, logger } from 'firebase-functions';
import { firebaseAdmin, corsHandler } from './config.js';

// Importar os handlers específicos de cada tipo de arquivo
// Estes handlers agora serão chamados com base no uploadType ou fileType
import { handleOfxProcessing } from './processors/handleOfxProcessing.js';
// import { handleCsvProcessing } from './processors/handleCsvProcessing.js';
import { handleCreditCardCsvProcessing } from './processors/handleCreditCardCsvProcessing.js'; // <-- NOVA IMPORTAÇÃO

export const processUploadedFile = https.onRequest((req, res) => {
    corsHandler(req, res, async () => {
        if (req.method !== 'POST') {
            logger.warn('Método não permitido para processUploadedFile.');
            return res.status(405).send('Method Not Allowed');
        }

        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            logger.warn('Token de autenticação ausente ou malformado.');
            return res.status(401).json({ error: 'Token de autenticação ausente ou inválido.' });
        }

        let decodedToken;
        try {
            decodedToken = await firebaseAdmin.auth().verifyIdToken(authHeader.split('Bearer ')[1]);
        } catch (error) {
            logger.error('Erro ao verificar token de autenticação:', error);
            return res.status(401).json({ error: 'Token de autenticação inválido.' });
        }

        const userId = decodedToken.uid;
        // Destructure os novos campos do req.body
        const { fileUrl, fileType, bank, uploadType } = req.body; // <-- ADICIONADO `bank` e `uploadType`

        if (!fileUrl || !fileType) {
            return res.status(400).json({ error: 'URL do arquivo e tipo de arquivo são obrigatórios.' });
        }

        logger.info(`Processando arquivo do tipo ${fileType} (uploadType: ${uploadType || 'none'}) para o usuário ${userId}. URL: ${fileUrl}, Banco: ${bank || 'N/A'}`);

        try {
            let result;
            // Roteamento principal baseado no uploadType, se especificado
            if (uploadType === 'credit_card_statement') {
                // Chama o handler específico para cartão de crédito, passando o banco e o tipo de arquivo
                result = await handleCreditCardCsvProcessing(userId, fileUrl, fileType, bank);
            } else {
                // Roteamento existente para tipos de arquivo genéricos (extratos bancários)
                switch (fileType.toLowerCase()) {
                    case 'ofx':
                        result = await handleOfxProcessing(userId, fileUrl);
                        break;
                    case 'csv':
                        result = await handleCreditCardCsvProcessing(userId, fileUrl);
                        break;
                    case 'pdf':
                        return res.status(501).json({ status: 'error', message: 'Processamento de PDF ainda não implementado.' });
                    case 'xls':
                    case 'xlsx':
                        return res.status(501).json({ status: 'error', message: 'Processamento de Excel ainda não implementado.' });
                    default:
                        return res.status(400).json({ status: 'error', message: `Tipo de arquivo "${fileType}" não suportado para este tipo de upload.` });
                }
            }

            return res.status(200).json(result);

        } catch (error) {
            logger.error(`Erro ao processar arquivo ${fileType} (uploadType: ${uploadType || 'none'}):`, error);
            return res.status(500).json({ status: 'error', message: `Erro interno ao processar o arquivo ${fileType}.`, details: error.message });
        }
    });
});