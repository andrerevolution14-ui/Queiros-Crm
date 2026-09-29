# Queirós CRM — Life & Business Management

Plataforma pessoal e minimalista de alto desempenho, inspirada na ergonomia e fluidez do **Linear** e **Notion**, desenhada para a gestão estratégica de múltiplos negócios, tarefas prioritárias com gamificação subtil de produtividade, agenda unificada e sistema de notas em camadas.

---

## 🚀 Stack Tecnológica

- **Frontend & Backend**: Next.js 14+ (App Router), TypeScript Estrito
- **Base de Dados**: [Neon](https://neon.tech) (PostgreSQL Serverless)
- **ORM**: Prisma 6+
- **Estilização**: Tailwind CSS com tema executivo dark e micro-animações
- **Ícones**: Lucide React
- **Datas & Calendário**: `date-fns`
- **Testes Unitários**: Vitest

---

## 🏢 Os 5 Negócios Pré-Configurados

O sistema já vem estruturado com os 5 negócios dedicados:

1. **Wholetailing** (`#0ea5e9` - Sky Blue)  
   *Aquisição e revenda ágil de imóveis com margem e liquidez rápida.*
2. **Construção (Empresa de Construção Geral)** (`#f59e0b` - Amber)  
   *Gestão de empreitadas, autos de medição, subempreiteiros e obras em curso.*
3. **Promoção Imobiliária (Construção de Raiz — Moradias e Prédios)** (`#6366f1` - Indigo)  
   *Desenvolvimento de projetos de raiz, licenciamentos camarários e vendas.*
4. **Fix and Flip** (`#ec4899` - Rose)  
   *Compra de imóveis degradados, reabilitação acelerada e venda pelo valor máximo.*
5. **Aquisição de Clientes (Energias Renováveis)** (`#10b981` - Emerald)  
   *Prospeção comercial, dimensionamento solar e fecho de contratos de autoconsumo.*

---

## ⚡ Funcionalidades Core

### 1. Dashboard Central Executivo (`/`)
- **Barra de Progresso Semanal Gamificada**: Indicador visual dinâmico com métricas de desempenho (ex: *24/30 Concluídas - 80%*), Nível de Foco e pontos XP subtis por tarefa terminada.
- **Lista Global de Tarefas Prioritárias**: Agregação de todas as tarefas pendentes, rigorosamente ordenadas por **Prioridade** (`Urgente` → `Alta` → `Média` → `Baixa`) e **Data Limite**.
- **Mini-Agenda de Hoje**: Compromissos, reuniões, escrituras e visitas a obras do dia com badges e horários.
- **Conclusão com 1 Clique**: Alternância instantânea de estado (`A Fazer` → `Em Progresso` → `Concluída`) com atualização otimista.

### 2. Gestão de Tarefas (`/tasks`)
- Visualização alternável entre **Lista** e quadro **Kanban**.
- Filtro por negócio ou visão consolidada.
- Modais com validação estrita (Título, Descrição, Negócio, Prioridade, Data Limite, Estado).

### 3. Agenda & Calendário (`/calendar`)
- Visualização Mensal e Semanal interativa.
- Sincronização automática entre eventos da agenda e prazos de tarefas (*due dates*).
- Adição rápida de eventos em qualquer data selecionada.

### 4. Sistema de Notas em Camadas (`/notes`)
- **Notas Globais** (estratégia pessoal/vida) e **Notas por Negócio** (isoladas para cada um dos 5 negócios).
- **Editor Rich Text / Markdown**: Suporte para cabeçalhos, negrito, itálico, listas e checklists de tarefas (`- [ ]`).
- **Pesquisa Instantânea**: Pesquisa em tempo real por título, conteúdo e `searchable_index`.

### 5. Páginas Dedicadas por Negócio (`/businesses/[id]`)
- Visão focada exclusivamente nas tarefas, notas e compromissos do negócio selecionado, com cabeçalho personalizado e progresso isolado.

---

## 🛠️ Configuração e Instalação

### 1. Clonar ou Aceder ao Repositório
```bash
cd Queirós-Crm
npm install
```

### 2. Configurar Variáveis de Ambiente (Neon PostgreSQL)
Copie o ficheiro `.env.example` para `.env`:
```bash
cp .env.example .env
```

Edite o `.env` com a sua string de ligação do Neon:
```env
DATABASE_URL="postgresql://neondb_owner:SEU_PASSWORD@ep-seu-projeto-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require"
```

> **Nota de Resiliência**: Se a base de dados Neon ainda não estiver configurada no momento da execução, o CRM deteta automaticamente e entra em **Modo Local / Demo**, permitindo testar e usar toda a interface sem erros de conexão.

### 3. Sincronizar o Schema com a Neon
```bash
npx prisma db push
```

### 4. Popular a Base de Dados (Seed Inicial)
Para criar os 5 negócios e dados exemplares de tarefas, eventos e notas:
```bash
npm run db:seed
```

---

## 🧪 Testes Unitários

O projeto inclui testes unitários em **Vitest** cobrindo a lógica crítica de negócio:
- Ordenação estrita por prioridade (`URGENT > HIGH > MEDIUM > LOW`)
- Desempate cronológico por data de vencimento mais próxima
- Cálculo de percentagem semanal, XP e níveis de produtividade

Para executar os testes:
```bash
npm test
```

---

## 📦 Scripts Disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento na porta `3000` |
| `npm run build` | Compila o bundle otimizado de produção com checagem de tipos estrita |
| `npm run start` | Inicia o servidor em modo de produção |
| `npm test` | Executa a suite de testes unitários com o Vitest |
| `npm run db:generate` | Gera o cliente Prisma a partir do `schema.prisma` |
| `npm run db:push` | Sincroniza o schema do Prisma diretamente com o Neon PostgreSQL |
| `npm run db:seed` | Executa o seed com os 5 negócios e dados iniciais |

---

## 📂 Estrutura do Projeto

```
Queirós-Crm/
├── prisma/
│   ├── schema.prisma         # Schema PostgreSQL para Neon (Business, Task, Event, Note)
│   └── seed.ts               # Seed com os 5 negócios e dados de demonstração
├── src/
│   ├── app/
│   │   ├── api/              # API Routes (tasks, businesses, events, notes)
│   │   ├── businesses/[id]/  # Páginas dedicadas para cada negócio
│   │   ├── calendar/         # Página de Agenda & Calendário
│   │   ├── notes/            # Página de Sistema de Notas em Camadas
│   │   ├── tasks/            # Página de Gestão de Tarefas (Lista & Kanban)
│   │   ├── globals.css       # Design System executivo dark
│   │   ├── layout.tsx        # Layout raiz com CRMShell
│   │   └── page.tsx          # Dashboard Central
│   ├── components/
│   │   ├── calendar/         # Componente de Calendário mensal/semanal
│   │   ├── dashboard/        # Barra de Progresso Semanal, Lista Global, Mini-Agenda
│   │   ├── events/           # Modal de eventos e reuniões
│   │   ├── layout/           # Sidebar executiva e Header com datas em PT
│   │   ├── notes/            # Editor de notas com markdown e abas
│   │   └── tasks/            # Modal de criação/edição de tarefas
│   └── lib/
│       ├── api-client.ts     # Cliente tipado para chamadas à API
│       ├── constants.ts      # Definição dos 5 negócios, pesos e paleta subtil
│       ├── db-service.ts     # Camada de dados dual (Neon Serverless + Fallback)
│       ├── prisma.ts         # Singleton do cliente Prisma
│       ├── task-utils.ts     # Funções puras de ordenação e progresso semanal
│       ├── task-utils.test.ts # Testes unitários com Vitest
│       ├── types.ts          # Tipos estritos do TypeScript
│       └── utils.ts          # Utilitário cn (clsx + tailwind-merge)
├── .env.example              # Exemplo de configuração para o Neon
├── package.json
└── tsconfig.json
```
