# Onboarding Kickoff — painel de onboarding de clientes de ERP

> ⚠️ **Versão de portfólio.** Este repositório é uma vitrine de código extraída de uma
> ferramenta interna real. **Não contém dados reais**: nenhum cliente, contato, CNPJ,
> chave, URL de projeto ou banco de produção. Tudo que aparece nos prints e no modo demo
> (empresas, pessoas, datas, guias) é **fictício**. O histórico git é novo e limpo.

🇬🇧 **English summary** — A React + TypeScript + Supabase dashboard that guides ERP
customer onboarding from the sales handoff to the customer's first success: handoff form,
kickoff meeting with a question-driven survey that builds the implementation schedule,
validation checklist, an onboarding pipeline (kanban), a per-customer 360° view, a public
read-only link for the customer, and an internal PDF guide library. Exports (PDF, PPTX,
DOCX, WhatsApp summary) are generated in code. This is a **portfolio edition**: it runs
out of the box in a **demo mode** with an in-memory fake backend and fictional data.
See [Run it](#como-rodar) and [What is (not) included](#o-que-está-e-o-que-não-está-nesta-vitrine).

---

## O problema

O onboarding de um cliente de ERP ia do handoff comercial ao primeiro sucesso espalhado em
planilhas, formulários e PDFs soltos. O analista reescrevia cronograma, checklist e resumo
para o WhatsApp a cada cliente, e o cliente não tinha um lugar único para ver o plano e o
progresso.

## A solução

Uma aplicação web única que o analista conduz **durante a reunião** e que deixa o cliente
acompanhando o mesmo plano:

1. **Handoff** — passagem do comercial para a implantação (módulos, perfil fiscal, produção, dores).
2. **Kickoff** — o analista responde ao levantamento por perguntas-chave com o cliente e o app
   monta o cronograma da implantação (etapas, dias úteis, datas e Go Live).
3. **Checklist de validação** — critérios por etapa para confirmar que a implementação está pronta.
4. **Pipeline** — carteira de clientes em kanban por fase do funil, com régua de progresso.
5. **Ficha 360 do cliente** — régua de progresso, gravações dos treinamentos e link do cliente.
6. **Link público** (`/view/:token`) — página somente leitura que o cliente recebe, sem login.
7. **Guias** — biblioteca interna de PDFs (envio, busca, download seguro).

## Prints (todos com dados fictícios)

| Tela | Print |
|---|---|
| Início | ![Início](docs/prints/01-inicio.png) |
| Kickoff · cabeçalho e régua de progresso | ![Kickoff](docs/prints/02-kickoff.png) |
| Kickoff · modo Apresentação, levantamento por perguntas | ![Levantamento](docs/prints/02b-kickoff-levantamento-perguntas.png) |
| Kickoff · mapa das etapas | ![Mapa das etapas](docs/prints/02c-kickoff-mapa-etapas.png) |
| Kickoff · resultado do levantamento e cronograma | ![Resultado](docs/prints/02d-kickoff-resultado-levantamento.png) |
| Handoff | ![Handoff](docs/prints/03-handoff.png) |
| Pipeline (kanban) | ![Pipeline](docs/prints/04-pipeline.png) |
| Ficha 360 do cliente | ![Ficha 360](docs/prints/05-cliente-360.png) |
| Link público do cliente | ![Link público](docs/prints/06-link-publico-cliente.png) |
| Checklist de validação | ![Checklist](docs/prints/07-checklist.png) |
| Biblioteca de guias | ![Guias](docs/prints/08-guias.png) |

## Funcionalidades (conferidas no código)

**Kickoff (`/kickoff`, `/kickoff/:id`)**
- Formulário do cliente em seções (cliente, contexto, fiscal/sistema, módulos e prazos, pessoas, reunião e notas).
- **Levantamento por perguntas-chave** (`src/lib/levantamento.ts`): cada resposta define o que entra no cronograma.
  Sim entra, Não fica riscado, sem resposta fica "a confirmar". Respostas Sim/Não usam duas caixas
  (`SimNao.tsx`) para não confundir "Não" com "ainda não respondido".
- Dois modos de exibição: **Apresentação** (perguntas grandes e mapa visual das etapas, para a reunião com o cliente)
  e **Analista** (kanban editável com reordenação por arrastar e soltar via `@dnd-kit`, filtros e detalhes).
- Cronograma calculado (dias úteis por etapa, datas e Go Live). O campo Go Live aceita apenas data.
- Régua de progresso com etapas concluídas e etapas que "não se aplicam".
- Compatibilidade: cliente no modelo antigo segue no cronograma antigo; desligar o levantamento não apaga as respostas.
- Link de compartilhamento somente leitura.
- Exportações geradas por código (não por captura de tela): **PDF**, **PPTX**, roteiro por etapa em PDF e resumo para **WhatsApp**.

**Handoff (`/handoff`, `/handoff/:id`)** — formulário em seções com exportação em **PDF** e **DOCX**.

**Checklist (`/checklist`, `/checklist/:id`)** — itens Sim / Não / Em análise por etapa, progresso por etapa,
exportação em **PDF** e **DOCX**.

**Pipeline (`/historico`)** — kanban e lista por fase, busca, indicadores, exportação em **PDF** e **CSV (Excel)**.

**Ficha 360 (`/cliente/:id`)** — fase do pipeline, atalhos para handoff/kickoff/checklist, régua de progresso e
gravações dos treinamentos por etapa.

**Link público (`/view/:token`)** — progresso, treinamentos e gravações, cronograma e objetivo do onboarding. Lê os
dados por uma função RPC (`get_shared_kickoff`) que devolve só uma lista permitida de campos.

**Guias (`/guias`)** — biblioteca interna de PDFs:
- envio (apenas admin), validação de tipo e de tamanho (até 10 MB), metadados, edição e desativação;
- busca por título/categoria/descrição e filtro por categoria;
- visualização e download **sempre por URL assinada com validade de 120 segundos** (nunca URL pública);
- permissões: admin gerencia; membro com a chave de página `guias` só vê guias ativos;
- regras de acesso no banco (RLS e policies do Storage) em [`supabase/migrations/biblioteca_guias.sql`](supabase/migrations/biblioteca_guias.sql).

## Decisões de projeto que valem destaque

- **Permissão por página no banco, não só no front**: o front esconde botões, a RLS é quem barra (ver migration dos guias).
- **Segredos fora do código**: o front só conhece a URL e a chave anônima do Supabase.
- **Documentos gerados por código** (jsPDF, pptxgenjs, docx), reproduzíveis e testáveis, em vez de capturas de tela.
- **Modo demo** com backend falso em memória para rodar e demonstrar sem nenhum banco.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS · React Router 7 · Supabase JS (auth por e-mail/senha, Postgres com RLS,
Storage) · `@dnd-kit` · jsPDF · pptxgenjs · docx · ESLint. Pensado para hospedagem estática (ex.: Vercel; há um `vercel.json`
com cabeçalhos de segurança e *rewrite* de SPA).

## Como rodar

```bash
npm install
npm run dev        # abre em http://localhost:5173 em MODO DEMO
```

Sem variáveis de ambiente o app usa o **modo demo** (`src/lib/mock/`): um cliente Supabase falso, em memória (com
`localStorage`), semeado com dados fictícios. Você entra automaticamente como `demo@example.com` (qualquer senha serve)
e os dados criados somem ao limpar o armazenamento do navegador.

O link público funciona no modo demo com um token fictício: `/view/demo-token-ficticio`.

Para usar um Supabase real, copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
Você precisará criar o schema (aqui só está a migration dos guias).

```bash
npm run build   # tsc -b && vite build
npm run lint
```

## O que está (e o que não está) nesta vitrine

**Incluído:** Início, Handoff, Kickoff (com levantamento, modo Apresentação/Analista, exportações), Checklist, Pipeline,
Ficha 360, link público e Guias, mais o modo demo e a migration dos guias.

**Não incluído de propósito:** schema completo e demais migrations, edge functions, integrações com serviços externos
(CRM, e-mail, IA, métricas), dados e conteúdos internos de treinamento, e as demais telas da ferramenta original
(por exemplo Primeiro Sucesso, Próximos Passos, Guia pós-reunião, Monitor, administração de usuários). Nomes de
tabelas/colunas e textos foram generalizados (por exemplo "CRM" no lugar do nome do produto) e a marca foi trocada por
uma identidade neutra ("ERP Exemplo"). Dados, nomes e valores nos prints e no seed são inventados.

## Autor

Desenvolvido por Sandro Luis (assinatura "develop by" mantida nos PDFs exportados).

## Licença / License

Código distribuído sob a licença [MIT](LICENSE). Copyright (c) 2026 Sandro Luis.

Released under the [MIT License](LICENSE).
