# FURY — Mini-API (webhook + BullMQ)

Mini-API em **Node.js 20+**, **TypeScript** e **Express** que simula o fluxo do produto FURY: recebe notificação de violação em anúncio, valida com **Zod**, enfileira um job de **takedown** no **BullMQ** (Redis) e expõe consulta de status do job.

## Requisitos

- Node.js **20+**
- **Docker Desktop** ligado o tempo todo (Windows), para subir o Redis com `docker compose`

## Como rodar

1. **Abra o Docker Desktop** e espere ficar pronto (engine rodando).

2. Na **raiz do projeto**, suba o Redis:

   ```bash
   docker compose up -d
   ```

   Conferir se o container está no ar (opcional):

   ```bash
   docker compose ps
   ```

   Deve aparecer o serviço `redis` como **running**. Redis em `127.0.0.1:6379`.

3. **Env:** copie o exemplo para `.env`

   - Windows (cmd/PowerShell na pasta do projeto): `copy .env.example .env`
   - Linux/macOS: `cp .env.example .env`

4. **Dependências:** `npm install`

5. **Dois terminais** na pasta do projeto (API e worker são processos separados):

   - Terminal 1: `npm run dev:api` → deve logar `API ouvindo em http://127.0.0.1:3000`
   - Terminal 2: `npm run dev:worker` → deve logar `Worker BullMQ iniciado...`

Se aparecer **`ECONNREFUSED 127.0.0.1:6379`**, o Redis não está acessível: confira o Docker Desktop, rode de novo `docker compose up -d` e só então suba API/worker.

## Como validar se funcionou

1. **API no ar:** abra no navegador `http://127.0.0.1:3000/health` → esperado: `{"ok":true}`.

2. **Webhook (POST):** não use a barra de endereço do navegador. No **PowerShell**:

   ```powershell
   $body = @{
     adId = "ad_123"
     tenantId = "tenant_456"
     violationType = "PROHIBITED_TERM"
     severity = "HIGH"
     detectedAt = "2026-05-21T17:45:00.000Z"
   } | ConvertTo-Json

   Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/webhook/violation" -Body $body -ContentType "application/json"
   ```

   Esperado: objeto com **`jobId`** (ex.: `takedown:tenant_456:ad_123`).

3. **Status do job:** no navegador, use o `jobId` trocando `:` por `%3A`, por exemplo:

   `http://127.0.0.1:3000/jobs/takedown%3Atenant_456%3Aad_123`

   Esperado (fluxo ok): `status` = **`completed`**, `result.httpStatus` = **200**, `error` = **null**, `attempts` ≥ 1.

4. **Worker:** no terminal do worker, após o POST, deve aparecer log de job **concluído** (ou falha, se você forçar URL de erro no `.env`).

## Endpoints

### `GET /health`

Verificação simples.

### `POST /webhook/violation`

Recebe o payload da violação (**POST** com JSON; na barra do navegador não funciona). Exemplos de chamada: ver seção **Como validar se funcionou** e o bloco **curl** abaixo.

Respostas:

- **400** — payload inválido (detalhes em `issues`)
- **202** — job aceito na fila; corpo: `{ "jobId": "..." }`

**Exemplo (Git Bash / macOS / Linux)**

```bash
curl -s -X POST "http://127.0.0.1:3000/webhook/violation" \
  -H "Content-Type: application/json" \
  -d '{
    "adId":"ad_123",
    "tenantId":"tenant_456",
    "violationType":"PROHIBITED_TERM",
    "severity":"HIGH",
    "detectedAt":"2026-05-21T17:45:00.000Z"
  }'
```

**PowerShell:** use o bloco da seção **Como validar se funcionou**.

### `GET /jobs/:id`

Retorna o estado atual do job na fila:

```json
{
  "jobId": "takedown:tenant_456:ad_123",
  "status": "completed",
  "attempts": 1,
  "result": { "httpStatus": 200 },
  "error": null
}
```

Use o `jobId` devolvido pelo webhook (formato estável: `takedown:<tenantId>:<adId>`).

## Comportamento principal

- **Validação (Zod):** enums e `detectedAt` em ISO 8601 (com suporte a offset, ex. `...Z` ou `...+00:00`).
- **Worker:** faz `GET` em `META_SIMULATOR_URL` (padrão: JSONPlaceholder `posts/1`). **2xx** conclui o job com `result.httpStatus`. **4xx/5xx**, erro de rede ou **timeout** (`HTTP_REQUEST_TIMEOUT_MS`) falham o attempt.
- **Retry:** até **3 tentativas** com **backoff exponencial** (base `2000ms`) via BullMQ.
- **Idempotência:** o mesmo par `tenantId` + `adId` não cria outro job enquanto existir um job **ativo** na fila (`waiting`, `active`, `delayed`, `paused`, etc.). Se o anterior já terminou (`completed` / `failed`), o job antigo é removido para liberar o `jobId` e um novo processamento pode ser enfileirado.

## Build de produção

```bash
npm run build
npm run start:api
npm run start:worker
```

## Estrutura de pastas

```
src/
  app.ts                 # Express + middlewares
  server.ts              # Bootstrap da API
  worker.ts              # Bootstrap do worker BullMQ
  config/env.ts          # Env tipado com Zod
  schemas/               # Contratos de entrada
  queues/                # Fila BullMQ + regras de enqueue
  processors/            # Lógica do job (orquestra serviços)
  services/              # HTTP “Meta”, leitura de status do job
  routes/                # Rotas HTTP
  lib/                   # Utilitários (Redis, jobId)
```

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `PORT` | Porta da API (padrão `3000`) |
| `REDIS_HOST` | Host do Redis |
| `REDIS_PORT` | Porta do Redis |
| `REDIS_PASSWORD` | Senha (opcional) |
| `HTTP_REQUEST_TIMEOUT_MS` | Timeout da chamada HTTP do worker |
| `META_SIMULATOR_URL` | URL substituta da Meta (padrão JSONPlaceholder) |

Para testar falhas/retry sem mudar código, altere `META_SIMULATOR_URL` para algo como `https://httpbin.org/status/500` (atenção: serviço público de terceiros).
