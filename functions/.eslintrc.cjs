module.exports = {
  root: true,
  env: {
    es2021: true,
    node: true, // Ainda é necessário para reconhecer globals do Node.js (exceto require/exports)
  },
  extends: [
    'eslint:recommended',
    'google',
  ],
  rules: {
    quotes: ['error', 'single'],
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': 'off',
  },
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module', // <-- ADICIONE ESTA LINHA! Indica que os arquivos são ES Modules
  },
  // Remova a seção 'globals' se você a adicionou para 'module', 'exports', 'require',
  // pois esses não serão mais globais em um contexto ES Module.
};