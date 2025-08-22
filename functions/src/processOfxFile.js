// functions/src/processOfxFile.js
import { https, logger } from 'firebase-functions';
// Importe FieldValue do firebase-admin/firestore, pois ele é usado para serverTimestamp()
import { FieldValue } from 'firebase-admin/firestore'; 
import ofx from 'ofx';
import iconv from 'iconv-lite';

// Importa as configurações compartilhadas
import { db, storage, corsHandler, firebaseAdmin } from './config.js';
// Importa as funções utilitárias
import { parseOfxDescription } from './utils/helpers.js';

export const processOfxFile = https.onRequest((req, res) => {
  corsHandler(req, res, async () => {

    if(req.method !== 'POST'){
        logger.warn("Método não permitido.")
        return res.status(405).send('Method Not Allowed')
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.warn('Token de autenticação ausente ou malformado.');
        return res.status(401).json({ error: 'Token de autenticação ausente ou inválido.' });
    }

    const idToken = authHeader.split('Bearer ')[1];

    let decodedToken;
    try {
        // Usa firebaseAdmin.auth() em vez de admin.auth()
        decodedToken = await firebaseAdmin.auth().verifyIdToken(idToken);
    } catch (error) {
        logger.error('Erro ao verificar token de autenticação:', error);
        return res.status(401).json({ error: 'Token de autenticação inválido.' });
    }

    const userId = decodedToken.uid;
    const { fileUrl } = req.body;

    if (!fileUrl) {
        return res.status(400).json({ error: 'A URL do arquivo OFX é obrigatória.' });
    }

    try {
        let actualBucketName;
        let actualFilePath;

        const regex = /https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/(.+?)\/o\/(.+?)(?:\?.*)?$/;
        const match = fileUrl.match(regex);

        if(match && match[1] && match[2]){
            actualBucketName = decodeURIComponent(match[1]);
            actualFilePath = decodeURIComponent(match[2]);
            logger.log(`DEBUG: Extracted Bucket: ${actualBucketName}, Path: ${actualFilePath}`);
        }else{
            logger.log("Erro ao extrair bucket e path da URL do arquivo:", fileUrl)
            throw new https.HttpsError('invalid-argument', 'URL do arquivo OFX em formato inválido ou inesperado.')
        }

        logger.log(`Downloading file from bucket: ${actualBucketName}, path: ${actualFilePath} for user: ${userId}`);

        // Usa a instância de storage importada
        const bucket = storage.bucket(actualBucketName);
        const file = bucket.file(actualFilePath);

        const [contentsBuffer] = await file.download()

        const headerScanLength = Math.min(contentsBuffer.length, 1000)
        const headerStringForCharsetDetection = contentsBuffer.toString('latin1', 0, headerScanLength)

        logger.log('DEBUG: headerStringForCharsetDetection(JSON.stringify - full scan string):', JSON.stringify(headerStringForCharsetDetection))
        logger.log('DEBUG: headerStringForCharsetDetection.length:', headerStringForCharsetDetection.length);

        let detectedCharset = 'UTF-8'

        const charsetRegex = /CHARSET:\s*([^\r\n]+)/i;
        const charsetMatch = headerStringForCharsetDetection.match(charsetRegex)
        logger.log('DEBUG: charsetMatch result (full object):', charsetMatch);

        if(charsetMatch && charsetMatch[1]){
            let charsetFromHeader = charsetMatch[1].trim()
            logger.log(`DEBUG: Raw charset from header (from latin1 strin, trimmed): '${charsetFromHeader}'`)

            const lowerCharsetFromHeader = charsetFromHeader.toLowerCase()

            if(lowerCharsetFromHeader === '1252' || lowerCharsetFromHeader === 'windows-1252' || lowerCharsetFromHeader === 'cp1252'){
                detectedCharset = 'windows-1252'
            }else if(lowerCharsetFromHeader.includes('utf-8')){
                detectedCharset = 'utf-8'
            }else if(lowerCharsetFromHeader.includes('usascii') || lowerCharsetFromHeader.includes('ascii')){
                detectedCharset = 'ascii'
            }

            logger.log(`DEBUG: Final determined chrset for decoding: '${detectedCharset}'`)
        }else{
            logger.warn('DEBUG: Não foi possível encontrar o cabeçalho CHARSET ou ele está malformado. Usando UTF-8 como fallback')
             const encodingMatch = headerStringForCharsetDetection.match(/ENCODING:([^\r\n\u2028]+)/i);
             logger.log('DEBUG: encodingMatch result (full object):', encodingMatch);
             if (encodingMatch && encodingMatch[1]) {
                 const encodingFromHeader = encodingMatch[1].trim().toLowerCase();
                 if (encodingFromHeader.includes('usascii') || encodingFromHeader.includes('ascii')) {
                     detectedCharset = 'ascii';
                     logger.log(`DEBUG: Usando ENCODING: '${encodingFromHeader}' como charset de fallback: '${detectedCharset}'`);
                 }
             }
        }

        let ofxContent;
        if(iconv.encodingExists(detectedCharset)){
            ofxContent = iconv.decode(contentsBuffer, detectedCharset)
        }else {
            logger.warn(`Charset "${detectedCharset}"not recognized by iconv-lite, falling back to UTF-8`)
            ofxContent = contentsBuffer.toString('utf8')
        }

        ofxContent = ofxContent.replace(/\r\n/g, '\n')
        ofxContent = ofxContent.replace(/\r/g, '\n')
        ofxContent = ofxContent.replace(/\u2028/g, '\n')
        ofxContent = ofxContent.replace(/\u00A0/g, ' ')

        // 5. Parsear o Conteúdo OFX
        let parsedOfx;
        try {
            parsedOfx = ofx.parse(ofxContent);
        } catch (parseError) {
            logger.error('Erro ao parsear o arquivo OFX:', parseError);
            throw new https.HttpsError('internal', 'Não foi possível interpretar o arquivo OFX. Verifique se o formato está correto.', parseError.message);
        }

        // Extrair informações do extrato
        let bankAccountInfo;

        if(parsedOfx.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS){
            const stmtrs = Array.isArray(parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS)
                ? parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS[0]
                :parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS
            if(stmtrs?.BANKACCTFROM){
                bankAccountInfo = stmtrs.BANKACCTFROM
            }
        }

        if(!bankAccountInfo && parsedOfx.OFX?.CREDITCARDMSGSRSV1?.CCSTMTMTCRS){
            const ccstms = Array.isArray(parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS)
                ? parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS[0]
                : parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS
            if(ccstms?.CCACCTFROM){
                bankAccountInfo = ccstms.CCACCTFROM
            }
        }

        if(!bankAccountInfo || typeof bankAccountInfo !== 'object' || Array.isArray(bankAccountInfo)){
            logger.error('DEBUG: Não foi possível encontrar informações de conta válidas ou o formato é inesperado', bankAccountInfo)
            throw new https.HttpsError('failed-precondition', 'Não foi possível encontrar informações de conta bancária/cartão no extrato OFX ou o formato é inesperado.')
        }

        const bankId = bankAccountInfo.BANKID || 'UNKNOWN_BANK';
        const accountId = bankAccountInfo.ACCTID || 'UNKNOWN_ACCOUNT';
        const accountType = bankAccountInfo.ACCTTYPE || 'CHECKING';

        // Adicionar nome amigável do banco para o registro detalhado
        let friendlyBankName = bankId; // Padrão para bankId
        if (bankId === 'BRADESCO') friendlyBankName = 'Bradesco';
        else if (bankId === 'ITAU') friendlyBankName = 'Itaú';
        else if (bankId === 'BANCO DO BRASIL') friendlyBankName = 'Banco do Brasil';
        // Adicione mais mapeamentos conforme necessário (pode ser de uma configuração externa)

        const bankInfoForDetails = {
            bankId: bankId,
            accountId: accountId,
            accountType: accountType,
            bankName: friendlyBankName, // Nome amigável adicionado
        };

        // 6. Processar e Normalizar as Transações
        let ofxTransactions = []

        if(parsedOfx.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS){
            const stmtrs = Array.isArray(parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS)
                ? parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS[0]
                : parsedOfx.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS
            if(stmtrs?.BANKTRANLIST?.STMTTRN){
                ofxTransactions = Array.isArray(stmtrs.BANKTRANLIST.STMTTRN)
                ? stmtrs.BANKTRANLIST.STMTTRN
                : [stmtrs.BANKTRANLIST.STMTTRN]
            }
        }
        // Lógica para CREDITCARDMSGSRSV1
        if (parsedOfx.OFX?.CREDITCARDMSGSRSV1?.CCSTMTMTCRS) {
            const ccstms = Array.isArray(parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS)
                           ? parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS[0]
                           : parsedOfx.OFX.CREDITCARDMSGSRSV1.CCSTMTMTCRS;
            if (ccstms?.BANKTRANLIST?.STMTTRN) {
                ofxTransactions = Array.isArray(ccstms.BANKTRANLIST.STMTTRN)
                                  ? ccstms.BANKTRANLIST.STMTTRN
                                  : [ccstms.BANKTRANLIST.STMTTRN];
            } else if (ccstms?.CCBANKTRANLIST?.STMTTRN) {
                ofxTransactions = Array.isArray(ccstms.CCBANKTRANLIST.STMTTRN)
                                  ? ccstms.CCBANKTRANLIST.STMTTRN
                                  : [ccstms.CCBANKTRANLIST.STMTTRN];
            }
        }

        if (ofxTransactions.length === 0) {
            logger.warn(`Nenhuma transação encontrada no arquivo OFX para o usuário ${userId}.`);
            return res.status(200).json({
                status: 'no_transactions',
                message: 'Nenhum transação encontrada no arquivo OFX'
            })
        }

        // *** CRITICAL CHANGE: Verificar transações existentes na nova coleção `transaction_details` ***
        const originalTransactionsIdsFromOfx = ofxTransactions.map(t => t.FITID).filter(Boolean);
        // Usa a instância de db importada
        const userTransactionDetailsRef = db.collection(`users/${userId}/transaction`); // Nome da coleção alterado
        const existingTransactionsMap = new Map();

        // Buscar transações existentes em `transaction_details` para pré-categorização
        const chunkSize = 10; // Limite da consulta `in` do Firebase
        for (let i = 0; i < originalTransactionsIdsFromOfx.length; i += chunkSize) {
            const chunk = originalTransactionsIdsFromOfx.slice(i, i + chunkSize);
            if (chunk.length === 0) continue;

            const snapshot = await userTransactionDetailsRef.where('originalTransactionId', 'in', chunk).get();
            snapshot.forEach(doc => {
                const data = doc.data();
                // Assumindo que `transaction_details` armazena a categoria final do usuário em `confirmedCategory`
                existingTransactionsMap.set(data.originalTransactionId, {
                    docId: doc.id,
                    // Obter a categoria mais refinada de `transaction_details`
                    category: data.confirmedCategory || data.suggestedCategory || 'Outros'
                });
            });
        }

        logger.log(`Encontradas ${existingTransactionsMap.size} transações existentes no DB para o OFX atual.`);

        let hasNewTransactions = false;
        const stagedTransactionsToSave = [];

        for (const ofxTrn of ofxTransactions) {
            // Gerar um ID único para a transação se FITID estiver faltando
            // Usa a instância de db importada
            const originalId = ofxTrn.FITID || db.collection('dummy').doc().id;

            let description = ofxTrn.MEMO || ofxTrn.NAME || ofxTrn.NARRATIVE || 'Descrição não disponível';
            let type = 'UNKNOWN';
            const amountVal = parseFloat(ofxTrn.TRNAMT);

            // Determinar o tipo com base em TRNTYPE ou sinal do valor
            if (ofxTrn.TRNTYPE === 'DEBIT' || ofxTrn.TRNTYPE === 'XFEROUT' || ofxTrn.TRNTYPE === 'POS' || ofxTrn.TRNTYPE === 'ATM' || ofxTrn.TRNTYPE === 'CASH') {
                type = 'DEBIT';
            } else if (ofxTrn.TRNTYPE === 'CREDIT' || ofxTrn.TRNTYPE === 'DEP' || ofxTrn.TRNTYPE === 'XFERIN') {
                type = 'CREDIT';
            } else if (ofxTrn.TRNTYPE === 'OTHER') {
                if (!isNaN(amountVal)) {
                    type = amountVal < 0 ? 'DEBIT' : 'CREDIT';
                }
            }

            const amount = Math.abs(amountVal); // Sempre armazenar valor positivo, o tipo indica débito/crédito
            if (isNaN(amountVal)) { // Verificar o valor original para NaN
                logger.warn(`Valor inválido para transação: ${ofxTrn.TRNAMT}. Pulando esta transação.`);
                continue; // Alterado de `return` para `continue`
            }

            let transactionDate;
            try {
                let rawDate = ofxTrn.DTPOSTED;
                if (typeof rawDate === 'string') {
                    rawDate = rawDate.replace(/\[.*\]/, ''); // remove fuso horário como [-3:BRT]
                }
                const parsedDate = new Date(
                    rawDate.substring(0, 4) + '-' +
                    rawDate.substring(4, 6) + '-' +
                    rawDate.substring(6, 8) + 'T' +
                    rawDate.substring(8, 10) + ':' +
                    rawDate.substring(10, 12) + ':' +
                    rawDate.substring(12, 14)
                );
                if (isNaN(parsedDate.getTime())) {
                    throw new Error('Data inválida');
                }
                transactionDate = parsedDate;
            } catch (e) {
                logger.warn(`Data inválida para transação: ${ofxTrn.DTPOSTED}. Usando data atual.`);
                transactionDate = new Date(); // Fallback para data atual
            }

            // === Lógica de Normalização e Pré-categorização por Banco ===
            // Esta lógica modifica 'description', que se tornará 'processedDescription'
            let processedDescription = description;
            switch (bankId) {
                case 'BRADESCO':
                    processedDescription = processedDescription.replace(/BRADESCO CARTAO$/, '').trim();
                    break;
                case 'ITAU':
                    if (ofxTrn.NAME && ofxTrn.MEMO) {
                        processedDescription = `${ofxTrn.NAME} - ${ofxTrn.MEMO}`;
                    }
                    break;
                case 'BANCO DO BRASIL':
                    break;
            }

            // Lógica de Pré-categorização (Baseada em Palavras-chave)
            // Usa a função parseOfxDescription do helpers
            const { parsedTransactionCategoryType} = parseOfxDescription(processedDescription);
            let suggestedCategory = 'Outros'; // Fallback
            // Mapeamento simplificado para categoria final
            if (parsedTransactionCategoryType === 'Supermarket') suggestedCategory = 'Alimentação';
            else if (parsedTransactionCategoryType === 'Transport') suggestedCategory = 'Transporte';
            else if (parsedTransactionCategoryType === 'Health') suggestedCategory = 'Saúde';
            else if (parsedTransactionCategoryType === 'Income') suggestedCategory = 'Salário';
            else if (parsedTransactionCategoryType === 'Dining') suggestedCategory = 'Restaurante';
            else if (parsedTransactionCategoryType === 'Utilities') suggestedCategory = 'Contas da Casa';
            else if (parsedTransactionCategoryType === 'Sports') suggestedCategory = 'Esportes';
            else if (parsedTransactionCategoryType === 'Subscriptions') suggestedCategory = 'Assinaturas';


            const existsInDb = existingTransactionsMap.has(originalId);
            const existingData = existsInDb ? existingTransactionsMap.get(originalId) : null;

            if (!existsInDb) {
                hasNewTransactions = true;
            }

            // Construir o objeto de transação detalhado para `staged_transactions`
            const stagedTrn = {
                // --- Campos para o esquema `users/{userId}/transaction_details` ---
                userId: userId,
                // --- Adicionado o campo `source` para identificar a origem da transação ---
                source: 'ofx', // Indica a origem da transação

                originalFileUrl: fileUrl, // Armazena a URL do arquivo original para referência
                originalFileName: actualFilePath.split('/').pop(), // Armazena apenas o nome do arquivo
                originalTransactionId: originalId, // FITID do OFX (ou fallback gerado)

                date: firebaseAdmin.firestore.Timestamp.fromDate(transactionDate), // Usa firebaseAdmin.firestore.Timestamp
                type: type,
                amount: amount, // Armazenado como positivo, o tipo indica +/-
                rawDescription: description, // Manter descrição bruta para auditoria/referência
                processedDescription: processedDescription, // A descrição normalizada/limpa
                bankAccountInfo: bankInfoForDetails, // Usar o objeto de informações bancárias preparado

                suggestedCategory: suggestedCategory, // Categoria sugerida pela IA
                // `confirmedCategory` será definida pelo usuário durante a revisão, ou fallback para sugerida
                confirmedCategory: existingData ? existingData.category : suggestedCategory || 'Outros',

                status: 'pending_review', // Status para transações em staged_transactions aguardando confirmação do usuário

                createdAt: FieldValue.serverTimestamp(), // Usa FieldValue importado diretamente
                updatedAt: FieldValue.serverTimestamp(), // Usa FieldValue importado diretamente

                // --- Campos para reconciliação interna/propósitos de UI (não necessariamente armazenados em `transaction_details` final) ---
                existsInDb: existsInDb,
                existingDocId: existingData ? existingData.docId : null,
                currentCategoryInDb: existingData ? existingData.category : null
            };
            stagedTransactionsToSave.push(stagedTrn);
        }

        // --- Renomeado de `ofxUploadId` para `uploadBatchId` para ser genérico ---
        // Usa a instância de db importada
        const uploadBatchId = db.collection('tempUploads').doc().id; // Usando uma coleção dummy para geração de ID

        if (stagedTransactionsToSave.length === 0) {
            logger.log(`Nenhuma transação válida foi extraída do arquivo OFX para o usuário ${userId}`);
            return res.status(200).json({
                status: 'no_transactions',
                message: 'Nenhuma transação válida foi extraída do arquivo OFX.'
            });
        } else if (!hasNewTransactions) {
            logger.log(`Todas as transações do arquivo OFX para o usuário ${userId} já existem no banco de dados 'transaction_details'. Não salvando em staged_transactions.`);
            return res.status(200).json({
                status: 'all_exist',
                message: 'Todas as transações deste arquivo OFX já foram processadas. Nenhuma transação nova para revisar.',
                uploadBatchId: null // Retorna null para o ID, pois não há nada para revisar
            });
        } else {
            // 8. Salvar as transações na coleção temporária (staged_transactions) usando um Batch
            // Usa a instância de db importada
            const batch = db.batch();
            // Usa a instância de db importada
            const stagedTransCollectionRef = db.collection(`users/${userId}/staged_transactions`);

            stagedTransactionsToSave.forEach(trans => {
                // --- Atribuir o `uploadBatchId` gerado a cada transação preparada ---
                const transWithBatchId = { ...trans, uploadBatchId: uploadBatchId };
                // Usa a instância de db importada
                const newDocRef = stagedTransCollectionRef.doc();
                batch.set(newDocRef, transWithBatchId);
            });

            await batch.commit();

            logger.log(`OFX processado para o usuário ${userId}. Total de transações preparadas: ${stagedTransactionsToSave.length}. uploadBatchId: ${uploadBatchId}`);

            // --- Retornar o `uploadBatchId` para o cliente ---
            return res.status(200).json({
                status: 'success',
                message: 'Transações prontas para revisão.',
                uploadBatchId: uploadBatchId // O cliente usará este ID para buscar e exibir as transações
            });
        }
    } catch (error) {
        logger.error('Erro geral no Cloud Function processOfxFile:', error);
        return res.status(500).json({ error: 'Erro interno ao processar o arquivo OFX.', details: error.message });
    }
  });
});