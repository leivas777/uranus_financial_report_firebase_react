// functions/src/confirmAndPersistTransactions.js
import { https, logger } from "firebase-functions";
import { FieldValue } from "firebase-admin/firestore";

// Importa as configurações compartilhadas
import { db, corsHandler, firebaseAdmin } from "./config.js";
// Importa as funções utilitárias
import { normalize, parseOfxDescription } from "./utils/helpers.js";

export const confirmAndPersistTransactions = https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== "POST") {
      logger.warn("Método não permitido para confirmAndPersistTransactions.");
      return res.status(405).send("Method Not Allowed");
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      logger.warn("Token de autenticação ausente ou malformado.");
      return res
        .status(401)
        .json({ error: "Token de autenticação ausente ou inválido." });
    }

    const idToken = authHeader.split("Bearer ")[1];
    let decodedToken;
    try {
      decodedToken = await firebaseAdmin.auth().verifyIdToken(idToken);
    } catch (error) {
      logger.error("Erro ao verificar token de autenticação:", error);
      return res.status(401).json({ error: "Token de autenticação inválido." });
    }

    const userId = decodedToken.uid;
    const { uploadBatchId, action } = req.body;

    if (!userId || !uploadBatchId || !action) {
      return res
        .status(400)
        .json({
          status: "error",
          message:
            "Dados insuficientes (userId, uploadBatchId, ou action ausentes).",
        });
    }

    try {
      if (action === "confirm") {
        const batch = db.batch();
        const stagedTransCollectionRef = db.collection(
          `users/${userId}/staged_transactions`
        );
        const userTransactionsCollectionRef = db.collection(
          `users/${userId}/transactions`
        );
        const categorySuggestionsCollectionRef = db.collection(
          `users/${userId}/categorySuggestions`
        );
        const userCategoriesCollectionRef = db.collection(
          `users/${userId}/categories`
        );

        const stagedTransactionsSnapshot = await stagedTransCollectionRef
          .where("uploadBatchId", "==", uploadBatchId)
          .get();

        if (stagedTransactionsSnapshot.empty) {
          logger.warn(
            `nenhuma transação encontrada em staged_transactions para o batchId: ${uploadBatchId} para o usuário ${userId}`
          );
          return res
            .status(200)
            .json({
              status: "success",
              message:
                "Nenhuma transação para confirmar. Batch temporário já limpo ou inexistente",
            });
        }

        const numberOfTransactions = stagedTransactionsSnapshot.size;

        for (const doc of stagedTransactionsSnapshot.docs) {
          const t = doc.data();

          const transactionToSave = { ...t };

          if (
            typeof transactionToSave.date === "string" ||
            transactionToSave.date?.seconds === undefined
          ) {
            try {
              transactionToSave.date =
                firebaseAdmin.firestore.Timestamp.fromDate(
                  new Date(transactionToSave.date)
                );
            } catch (e) {
              logger.warn(
                `Falha ao parsear a data para transação staged: ${JSON.stringify(
                  t
                )}. Usando timestamp do servidor.`
              );
              transactionToSave.date = FieldValue.serverTimestamp();
            }
          }
          transactionToSave.createdAt = FieldValue.serverTimestamp();
          transactionToSave.updatedAt = FieldValue.serverTimestamp();
          transactionToSave.userId = userId;
          transactionToSave.status = "confirmed";

          delete transactionToSave.uploadBatchId;

          const newDocRef = userTransactionsCollectionRef.doc();
          batch.set(newDocRef, transactionToSave);

          const descriptionForParsing =
            transactionToSave.processedDescription ||
            transactionToSave.rawDescription;
          const { parsedTransactionCategoryType, entityName } =
            parseOfxDescription(descriptionForParsing);

          const suggestionTransactionType =
            transactionToSave.type === "DEBIT" ? "Expense" : "Income";

          if (transactionToSave.confirmedCategory && transactionToSave.type) {
            const categoryToSuggest = transactionToSave.confirmedCategory;
            const suggestionDocId = `${userId}_${suggestionTransactionType}_${normalize(
              entityName || descriptionForParsing || "undefined"
            )}_${normalize(
              parsedTransactionCategoryType || "generic"
            )}_${normalize(transactionToSave.type)}`;
            const suggestionDocRef =
              categorySuggestionsCollectionRef.doc(suggestionDocId);

            batch.set(
              suggestionDocRef,
              {
                userId: userId,
                transactionType: suggestionTransactionType,
                description: entityName || descriptionForParsing,
                parsedTransactionCategoryType:
                  parsedTransactionCategoryType || "N/A",
                category: categoryToSuggest,
                type: transactionToSave.type,
                createdAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
              },
              { merge: true }
            );
          }
          const categoryName = transactionToSave.confirmedCategory;
          if (categoryName) {
            const userCategoryDocRef =
              userCategoriesCollectionRef.doc(categoryName);
            batch.set(
              userCategoryDocRef,
              {
                name: categoryName,
                type:
                  transactionToSave.type === "CREDIT" ? "income" : "expense",
                isCustom: true,
              },
              { merge: true }
            );
          }
        }
        stagedTransactionsSnapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });

            await batch.commit();

            logger.info(`Total de ${numberOfTransactions} transações do batch ${uploadBatchId} confirmadas, persistidas e limpas de staged_transactions para o usuário ${userId}.`);
            return res.status(200).json({ status: 'success', message: `${numberOfTransactions} transações confirmadas com sucesso.` });

        } else if (action === 'cancel') {
            const batch = db.batch();
            const stagedTransCollectionRef = db.collection(`users/${userId}/staged_transactions`);

            const stagedTransactionsSnapshot = await stagedTransCollectionRef
                .where('uploadBatchId', '==', uploadBatchId)
                .get();

            stagedTransactionsSnapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });

            await batch.commit();

            logger.info(`Revisão do batch ${uploadBatchId} cancelada. Transações temporárias removidas para o usuário ${userId}.`);
            return res.status(200).json({ status: 'success', message: 'Revisão cancelada. Transações temporárias removidas.' });

        } else {
            return res.status(400).json({ status: 'error', message: 'Ação inválida. Ação deve ser "confirm" ou "cancel".' });
        }

    } catch (error) {
      logger.error(
        "Erro geral na Cloud Function confirmAndPersistTransactions:",
        error
      );
      return res
        .status(500)
        .json({
          status: "error",
          message: "Erro interno ao processar a revisão.",
          details: error.message,
        });
    }
  });
});
