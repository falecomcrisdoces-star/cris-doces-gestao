# Cris Doces Gestão — Fase 1 (local)

Aplicativo de gestão para confeitarias, rodando 100% no seu computador. Sem hospedagem, sem banco pago, sem cobrança real.

## O que instalar (uma vez)
1. **Node.js** (versão 20 ou mais nova): baixe em https://nodejs.org e instale clicando em "Avançar".

## Como iniciar
- **Windows:** dê dois cliques em `Iniciar (Windows).bat`.
- **Mac:** dê dois cliques em `Iniciar (Mac).command` (se o Mac bloquear, clique com o botão direito → Abrir).
- Ou, pelo terminal, dentro da pasta: `npm run dev`

O navegador abre em **http://localhost:3000**. Na tela inicial, clique em **Entrar na conta de demonstração**.

## Como parar e iniciar de novo
- Para parar: na janela preta (terminal), pressione `Ctrl + C` ou feche a janela.
- Para iniciar de novo: repita o passo "Como iniciar". Seus dados continuam salvos.

## Restaurar a demonstração / limpar os dados
- Clique na **bolinha com a sua inicial** (canto superior direito):
  - **Restaurar demonstração** — volta aos dados de exemplo (ótimo para repetir gravações).
  - **Começar com dados vazios** — apaga tudo para testar uma confeitaria nova.
- O **Painel de demonstração** (botão redondo no canto inferior direito) simula os estados da assinatura (ativa, pendente, recusada, tolerância, suspensa, cancelada, reativada).

## Produção da semana
Em **Produção da semana** escreva o que quer produzir (ex.: “1 bolo grande de chocolate e 100 bombons de morango”). O app confere o estoque, monta a lista de compras e mostra custo e venda projetada; o resumo também aparece em **Metas do mês**. As receitas precisam estar cadastradas (com ingredientes) para o cálculo funcionar.

## Onde ficam os dados
No próprio navegador (IndexedDB). Usar outro navegador ou limpar os dados do site começa do zero.

## Testes automáticos
`npm test` (regras de negócio e serviços). Teste de navegação: `python3 tests/e2e.py http://localhost:3000/index.html` (requer Playwright).

## Backup
Copie a pasta inteira do projeto para um pendrive ou nuvem. Os **dados** do navegador não vão junto na cópia da pasta; para guardar uma "foto" da demonstração, basta restaurá-la quando quiser.

## Arquitetura (para a Fase 2)
`js/domain` regras puras · `js/services` casos de uso · `js/repositories` persistência (IndexedDB/localStorage/memória; basta criar um `SupabaseRepository` com os mesmos métodos) · `js/demo` dados fictícios · `js/ui` telas e componentes · `js/domain/billing.js` planos e permissões por estado da assinatura.

## Limitações conhecidas desta fase
- Autenticação e pagamentos são **simulados** (não há segurança nem cobrança reais).
- A comunidade é demonstrativa (sem usuárias reais).
- Link público do cardápio e envio de mensagens: apenas na versão online.
