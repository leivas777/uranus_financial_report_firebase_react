// 1 - Pegar renda mensal do usuário
//     1.1 - Renda Líquida ( Salário, pró-labore, aposentadoria )
//     1.2 - Renda Extra/Variável ( Freelance, aluguéis, comissões, bônus, rendimentos de investimento ( média mensal ) )
// 2 - Pegar despesas mensais do usuário
//     2.1 - Despesas fixas (aluguéis/financiamento, contas de consumo ( água, luz internet), mensalidades, transporte fixo, seguros, assinaturas), saúde ( remédios fixos )
//     2.2 - Despesas variáveis ( alimentação, supermercado, restaurante ), lazer, vestuário, transporte (combustível, apps), saúde (consultas, remédios não fixos )
//     2.3 - Despesas Pontuais / Anuais (IPVA, IPTU, material escolar, viagens ( converter para média mensal ou provisionar ) )
// 3 - Pegar Dívidas do usuário
//     3.1 - Dívidas Curto Prazo (saldo devedor cartão, cheque-especial, empréstimo )
//     3.2 - Dívidas de Longo Prazo ( financiamento imobiliário, veículos, empréstimos consignados)
//     3.3 - Taxa de Juro de cada dívida (prazo restante)

//Renda:
//Renda Líquida:
//Buscar indicadores das "Tags" 'salário, pró-labore, aposentadoria' achar outra forma de coletar as informações diretamente do extrato, no campo descrição
// Renda Extra/Variável:
//Buscar indicadores das "tags" 'recebimento, aluguéis(entradas), comissões, rendimento de investimentos' achar outra forma de coletar diretamente do extrato no campo descrição

//Despesas:
// Despesas Fixas:
//Informações oriundas das "Tags" 'aluguéis (saída), financiamentos, água, luz, internet (comunicação), mensalidades ( escola, cursos, universidades ), transporte fixo??, seguros e assinaturas' buscar estas informações diretamente do extrato e criar uma regra para atualizar automativcamente
// Despesas Variáveis:
// Tags 'suoermercado, restaurante, lazer, transposrte (combustível, uber, 99), saúde e remédios não fixos (criar uma ferramenta que o usuário indique seus remédios "fixos" e assim quando ler a NF (novo componente) possa automaticamente indicar qual tipo e despesa)
// Despesas Pontuais:
// Buscar as Tags de impostos e identificar quais são os impostos que o usuário efetuou pagamento, material escolar (criar tag específica ou buscar sempre que descrição conter "papelaria"), viagens ( fazer média mensal de gastos com viagem, ou buscar informações de custos de viagem (criar uma calculadora de gastos com viagem, buscando média de gastos definido por: destino, época do ano, quantidade de pessoas, média de gastos de outros usuários e pesquisa na internet))
//Dívidas:
// Dívida de Curto-Prazo:
//Saldo devedor do cartão: pegar automáticamente através do upload da fatura ou via Open Finance



