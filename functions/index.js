// functions/index.js
// Importa suas funções de seus respectivos módulos
import { processOfxFile } from './src/processOfxFile.js';
import { confirmAndPersistTransactions } from './src/confirmAndPersistTransactions.js';
import { processUploadedFile } from './src/processUploadedFile.js';


// Exporta as funções para que o Firebase possa implantá-las
export {
  processOfxFile,
  confirmAndPersistTransactions,
  processUploadedFile

};