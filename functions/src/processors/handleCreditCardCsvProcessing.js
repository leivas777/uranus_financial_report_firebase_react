import { logger } from "firebase-functions";
import { Storage } from "@google-cloud/storage";
import { parse } from "csv-parse";
import { db, firebaseAdmin } from "../config.js";
import { FieldValue } from "firebase-admin/firestore";
import { normalize, suggestedCategory } from "../utils/helpers.js";

const csvConfigurations = {
  C6: {
    columnMapping: {
      "Data de Compra": "date",
      "Descrição": "description",
      "Valor (em R$)": "amount",
    },
    dateFormat: "DD/MM/YYYY",
    amountSeparator: ".",
    hasHeader: true,
    skipLines: 0,
    typeLogic: ({ rawAmount }) => {
      const parsedOriginalAmount = parseFloat(
        rawAmount.replace(/\./g, "").replace(",", ".")
      );
      return parsedOriginalAmount > 0 ? "DEBIT" : "CREDIT";
    },
    source: "C6_CreditCard",
  },
  BB: {
    columnMapping: {
      DTMOV: "date",
      DESCRICAO: "description",
      VALOR: "amount",
    },
    dateFormat: "DD/MM/YYYY",
    amountSeparator: ",",
    hasHeader: true,
    skipLines: 0,
    typeLogic: ({ rawAmount }) => {
      const parsedOriginalAmount = parseFloat(
        rawAmount.replace(/\./g, "").replace(",", ".")
      );
      return parsedOriginalAmount < 0 ? "DEBIT" : "CREDIT";
    },
    source: "BB_CreditCard",
  },
};

/**
 * Lida com o processamento de faturas de cartão de crédito.
 * Esta função será responsável por baixar o arquivo, parseá-lo
 * e transformá-lo em transações preparadas para revisão.
 *
 * @param { string } fileURL -> URL pública do arquivo no Firebase Storage
 * @return { Promise <string> } Conteúdo do arquivo como uma string
 * @throws { Error } Se a URL for inválida ou o download falhar.
 */
async function downloadFileContent(fileUrl) {
  let actualBucketName;
  let actualFilePath;

  const regex =
    /https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/(.+?)\/o\/(.+?)(?:\?.*)?$/
  const match = fileUrl.match(regex);

  if (match && match[1] && match[2]) {
    actualBucketName = decodeURIComponent(match[1]);
    actualFilePath = decodeURIComponent(match[2]);
  } else {
    logger.error(`Formato de URL do Firebase Storage inválido: ${fileUrl}`);
    throw new Error("Formato de URL do arquivo inválido ou inesperado");
  }

  const storageClient = new Storage();
  const bucket = storageClient.bucket(actualBucketName);
  const file = bucket.file(actualFilePath);

  const [contentsBuffer] = await file.download();
  return contentsBuffer.toString("utf8");
}

/**
 *
 * @param { string }csvContent - o conteúdo CSV bruto
 * @param { object }config - A configuração de parsing CSV (de `csvConfigurations`).
 * @returns {Promise<Array<object>>}Um array de objetos, onde cada objeto é uma linha do CSV
 */

async function parseCsvContent(csvContent, config) {
  const records = [];
  const parser = parse({
    columns: header => header.map(h => h.trim().replace("√ß", "ç").replace("√£", "ã")),
    skip_empty_lines: true,
    from_line: config.skipLines + 1,
    delimiter: [",", ";", "\t"],
    trim: true,
  });

  return new Promise((resolve, reject) => {
    parser.on("readable", function () {
      let record;
      while ((record = parser.read()) !== null) {
        console.log("Registro parseado:", record)
        records.push(record);
      }
    });
    parser.on("error", function (err) {
      reject(err);
    });
    parser.on("end", function () {
      resolve(records);
    });
    parser.write(csvContent);
    parser.end();
  });
}

/**
 *
 * @param {Array<object>} records = Registros CSV parseados.
 * @param {object} config - Configuração CSV para o banco/tipo específico
 * @param {string} userId - ID do usuário
 * @returns {Array<object>} Um array de objetos de transação padronizados
 */

function transformToStandardTransactions(records, config, userId, fileUrl) {
  const transactions = [];
  records.forEach((record) => {
    let date = null;
    let amount = 0;
    let description = "";
    let rawAmountString = "";

    for (const csvCol in config.columnMapping) {
      const standardField = config.columnMapping[csvCol];
      
      const rawValue = record[csvCol];

      if (rawValue !== undefined) {
        switch (standardField) {
          case "date":{
            try {
              let parsedDate;
              if (config.dateFormat === "DD/MM/YYYY") {
                const parts = rawValue.split("/");
                parsedDate = new Date(parts[2], parts[1] - 1, parts[0]);
              } else if (config.dateFormat === "YYYY-MM-DD") {
                parsedDate = new Date(rawValue);
              } else {
                parsedDate = new Date(rawValue);
              }
              if (isNaN(parsedDate.getTime())) {
                throw new Error("Data inválida ou formato não reconhecido.");
              }
              date = parsedDate;
            } catch (e) {
              logger.warn(
                `Falha ao parsear data '${rawValue}' para o formato '${config.dateFormat}'. Usando data atual. Erro: ${e.message}`
              );
              date = new Date();
            }
            break;}
          case "amount":{
            rawAmountString = String(rawValue);
            let cleanedAmount = rawAmountString;
            if (config.amountSeparator === ",") {
              cleanedAmount = cleanedAmount
                .replace(/\./g, "")
                .replace(",", ".");
            } else if (config.amountSeparator === ".") {
              cleanedAmount = cleanedAmount.replace(/,/g, "");
            }
            amount = parseFloat(cleanedAmount);
            if (isNaN(amount)) {
              logger.warn(
                `Falha ao parsear valor '${rawValue}'. Definido como 0.`
              );
              amount = 0;
            }
            logger.info(amount)
            break;}
          case "description":{
            description = String(rawValue).trim();
            break;}
        }
      }
    }
    let type = "UNKNOWN";
    if (config.typeLogic) {
      type = config.typeLogic({
        rawAmount: rawAmountString,
        parsedAmount: amount,
        originalRecord: record,
      });
    }

    const originalTransactionId = `csv_${normalize(description)}_${
      date ? date.getTime() : ""
    }_${amount.toFixed(2)}_${type}`;
    transactions.push({
      userId: userId,
      source: config.source, // 'C6_CreditCard' ou 'BB_CreditCard'
      originalFileUrl: fileUrl,
      originalTransactionId: originalTransactionId,
      date: firebaseAdmin.firestore.Timestamp.fromDate(date || new Date()),
      type: type,
      amount: amount,
      rawDescription: description,
      processedDescription: description, // Pode ser aprimorada com limpeza/normalização
      bankAccountInfo: {
        bankId: config.source.split("_")[0],
        accountType: "CREDIT_CARD",
        bankName: config.source.split("_")[0],
      },
      suggestedCategory: suggestedCategory(description), // Categoria inicial, pode ser melhorada com IA
      confirmedCategory: "Outros", // Padrão até ser confirmada pelo usuário
      status: "Pendente de Revisão",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      // `existsInDb`, `existingDocId`, `currentCategoryInDb` podem ser adicionados após a verificação de duplicatas
    });
  });
  return transactions;
}
/**
 *
 * @param {string} userId - O ID do usuário
 * @param {string} fileUrl - A URL do arquivo no Firebase Storage
 * @param {string} fileType - A extensão do arquivo (ex: 'csv')
 * @param {string} bank - O nome do banco ou identificador do tipo de extrato
 * @returns {Promise<object>} Um objeto com o status, mensagem e uploadBatchId
 */

export async function handleCreditCardCsvProcessing(userId, fileUrl, fileType, bank) {
  logger.info(
    `Iniciando processamento de fatura de cartão de crédito para o usuário ${userId}, banco ${bank}, tipo ${fileType}. URL: ${fileUrl}`
  );

  const config = csvConfigurations[bank];

  if (!config) {
    logger.error(`Nenhuma configuração CSV encontrada para o banco: ${bank}.`);
    throw new Error(
      `Ainda não temos esta funcionalida para o banco selecionado, estamos trabalhando para atendermos todos os bancos.`
    );
  }

  try {
    const csvContent = await downloadFileContent(fileUrl);

    const parsedRecords = await parseCsvContent(csvContent, config);
    logger.info(
      `Arquivo CSV parseado. Encontrados ${parsedRecords.length} registros.`
    );

    const stagedTransactions = transformToStandardTransactions(
      parsedRecords,
      config,
      userId,
      fileUrl
    );
    logger.info(
      `Transformados ${stagedTransactions.length} registros em transações preparadas.`
    );

    if (stagedTransactions.length === 0) {
      logger.warn(
        `Nenhuma transação válida foi extraída do arquivo CSV para o usuário ${userId}.`
      );
      return {
        status: "no_transactions",
        message: "Nenhuma transação válida foi extraída do arquivo CSV",
      };
    }

    const uploadBatchId = db.collection("tempUploads").doc().id;
    const batch = db.batch();
    const stagedTransCollectionRef = db.collection(
      `users/${userId}/staged_transactions`
    );

    stagedTransactions.forEach((trans) => {
      const transWithBatchId = { ...trans, uploadBatchId: uploadBatchId };
      const newDocRef = stagedTransCollectionRef.doc();
      batch.set(newDocRef, transWithBatchId);
    });

    await batch.commit();

    logger.info(
      `Processamento CSV concluído para o usuário ${userId}. Total de transações preparadas: ${stagedTransactions.length}. uploadBatchId: ${uploadBatchId}`
    );

    return {
      status: "success",
      message: "Transações CSV prontas para revisão.",
      uploadBatchId: uploadBatchId,
    };
  } catch (error) {
    logger.error(
      "Erro no processamento de CSV da fatura do cartão de crédito:",
      error
    );
    throw error;
  }
}
