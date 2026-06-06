Objetivo: transformar a planilha em um gerenciador financeiro web simples, editável e salvo na nuvem, mantendo a mesma lógica principal da planilha e acrescentando resumo + filtros.

1. Estrutura principal do app

- Criar uma tela inicial focada no mês selecionado.
- Separar o conteúdo em duas áreas principais:
  - Despesas mensais
  - Entradas/recebimentos do mês
- Adicionar um seletor de mês/ano no topo para navegar entre vários meses.

2. Campos preservados da planilha

- Despesas com os mesmos campos principais:
  - Descrição
  - Valor (R$)
  - Vencimento
  - Pago
- Entradas com os mesmos campos principais:
  - Data
  - Descrição
  - Valor (R$)
  - Recebido
- Permitir criar, editar e remover linhas em ambas as seções.
- Manter suporte a observações extras por item para acomodar anotações soltas que existem hoje na planilha.

3. Experiência de uso simples

- Exibir tudo em tabelas limpas e diretas, sem visual carregado.
- Usar campos editáveis de forma prática:
  - texto para descrição
  - valor monetário
  - data/dia de vencimento
  - checkbox para pago/recebido
- Ter botões claros de “adicionar despesa” e “adicionar entrada”.

4. Resumo do mês

- Mostrar no topo um resumo simples com:
  - Total de despesas
  - Total de entradas
  - Total pago
  - Total recebido
  - Saldo do mês
  - Pendências
- Atualizar esses números automaticamente conforme os dados forem editados.

5. Filtros

- Adicionar filtros simples para facilitar consulta:
  - por descrição
  - por status pago / pendente
  - por status recebido / não recebido
  - por vencimento
- Manter os filtros leves e fáceis de limpar.

6. Salvamento na nuvem

- Salvar os dados online para que não dependam do navegador.
- Estruturar os registros por mês, com listas separadas de despesas e entradas.
- Garantir que o usuário possa abrir outro mês sem misturar os dados.

7. Fluxo inicial com a sua planilha

- Importar os dados da planilha enviada como base do primeiro mês.
- Preservar os valores e campos identificados nela.
- Ajustar manualmente os campos soltos/anotações para caberem no modelo sem perder informação importante.

8. Organização das páginas

- Home mostrando o mês atual com resumo e tabelas.
- Navegação simples entre meses.
- Sem páginas extras desnecessárias nesta primeira versão.

9. Qualidade e usabilidade

- Validar campos obrigatórios para evitar linhas quebradas.
- Formatar valores em real.
- Garantir boa usabilidade em desktop e funcionamento aceitável no mobile.
- Substituir completamente a tela placeholder atual por conteúdo real do gerenciador.

10. Entrega da primeira versão

- Versão enxuta e funcional, fiel à planilha.
- Editável, com persistência na nuvem, resumo automático e filtros básicos.
- Pronta para depois evoluir com categorias, parcelamentos e relatórios, se você quiser.
