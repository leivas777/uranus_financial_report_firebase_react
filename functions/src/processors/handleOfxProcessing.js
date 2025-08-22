// functions/src/processors/handleOfxProcessing.js
import { logger } from 'firebase-functions';
import { Storage } from '@google-cloud/storage';
import { parse as ofxParse } from 'ofx-js'; // Supondo que você use uma biblioteca como 'ofx-js'
import { db, firebaseAdmin } from '../config.js';
import { FieldValue } from 'firebase-admin/firestore';
import { parseOfxDescription } from '../utils/helpers.js'; // Função auxiliar para parsing de descrição OFX
import { v4 as uuidv4 } from 'uuid'; // Para gerar IDs únicos de transação, se necessário

/**
 * Lida com o processamento de arquivos OFX.
 * @param {string} userId - O ID do usuário que está fazendo o upload.
 * @param {string} fileUrl - A URL do arquivo no Firebase Storage.
 * @returns {Promise<object>} Um objeto com o status, mensagem e uploadBatchId.
 */
export async function handleOfxProcessing(userId, fileUrl) {
    logger.info(`Iniciando processamento de arquivo OFX para o usuário ${userId}. URL: ${fileUrl}`);

    try {
        // 1. Baixar o arquivo do Firebase Storage
        const bucket = firebaseAdmin.storage().bucket();
        const fileRef = bucket.file(new URL(fileUrl).pathname.split('/').slice(3).join('/')); // Extrai o path do arquivo da URL
        const [contentsBuffer] = await fileRef.download();
        const ofxContent = contentsBuffer.toString('utf8');

        // 2. Parsear o conteúdo OFX
        const ofxData = ofxParse(ofxContent);

        // Extrair transações (o caminho exato pode variar dependendo do OFX e da biblioteca)
        const bankTransactions = ofxData.OFX.BANKMSGSRSV1.STMTTRNRS.STMTRS.BANKTRANLIST.STMTTRN;

        if (!bankTransactions || bankTransactions.length === 0) {
            logger.warn(`Nenhuma transação encontrada no arquivo OFX para o usuário ${userId}.`);
            return {
                status: 'no_transactions',
                message: 'Nenhuma transação válida encontrada no arquivo OFX.'
            };
        }

        const stagedTransactions = [];
        const uploadBatchId = db.collection('tempUploads').doc().id;

        for (const transaction of bankTransactions) {
            const datePosted = new Date(transaction.DTPOSTED);
            const amount = parseFloat(transaction.TRNAMT);
            const description = transaction.MEMO || transaction.NAME || 'Sem descrição';
            const type = amount < 0 ? 'DEBIT' : 'CREDIT'; // Lógica OFX

            const { entityName, parsedTransactionCategoryType } = parseOfxDescription(description);

            // Gerar um ID único baseado nos dados da transação OFX (se não houver um FITID)
            const originalTransactionId = transaction.FITID || uuidv4();

            stagedTransactions.push({
                userId: userId,
                source: 'OFX_Upload',
                originalFileUrl: fileUrl,
                originalTransactionId: originalTransactionId,
                date: firebaseAdmin.firestore.Timestamp.fromDate(datePosted),
                type: type,
                amount: Math.abs(amount), // Sempre armazena valor absoluto
                rawDescription: description,
                processedDescription: entityName,
                suggestedCategory: parsedTransactionCategoryType, // Usa a categoria parseada
                confirmedCategory: parsedTransactionCategoryType, // Padrão até ser confirmada pelo usuário
                status: 'pending_review',
                createdAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
                // ... outros campos relevantes do OFX como `TRNTYPE`, `CHECKNUM`, etc.
            });
        }

        // Salvar as transações na coleção `staged_transactions`
        const batch = db.batch();
        const stagedTransCollectionRef = db.collection(`users/${userId}/staged_transactions`);

        stagedTransactions.forEach(trans => {
            const transWithBatchId = { ...trans, uploadBatchId: uploadBatchId };
            const newDocRef = stagedTransCollectionRef.doc();
            batch.set(newDocRef, transWithBatchId);
        });

        await batch.commit();

        logger.info(`Processamento OFX concluído para o usuário ${userId}. Total de transações preparadas: ${stagedTransactions.length}. uploadBatchId: ${uploadBatchId}`);

        return {
            status: 'success',
            message: 'Transações OFX prontas para revisão.',
            uploadBatchId: uploadBatchId
        };

    } catch (error) {
        logger.error(`Erro ao processar arquivo OFX para o usuário ${userId}:`, error);
        throw new Error(`Falha ao processar arquivo OFX: ${error.message}`);
    }
}