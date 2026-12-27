# Divida

Aplicativo web progressivo (PWA) para registrar despesas de um grupo, calcular saldos e compartilhar dados para acertos por Pix. A interface é em JavaScript e CSS; o servidor usa Node.js com SQLite localmente ou MariaDB na hospedagem.

**A identidade do Divida usa azul e tons neutros. Verde é proibido em todos os estados da interface. Não há degradês nem movimentação automática de dinheiro.**

## Começar no computador

1. Instale **Node.js 22.13 ou mais recente**.
2. Abra o terminal na pasta `Divida`.
3. Inicie o aplicativo:

```bash
npm start
```

Abra [http://localhost:3000](http://localhost:3000). O banco `data/divida.sqlite` e uma chave local para cifrar os dados Pix são criados no primeiro início. Para instalar a dependência de MariaDB usada na hospedagem, execute `npm ci` antes de iniciar.

Se quiser personalizar a configuração, copie `.env.example` para `.env`. Os scripts carregam esse arquivo automaticamente. Em ambiente local, deixe `DIVIDA_ENCRYPTION_KEY` vazio para que uma chave privada seja criada e reutilizada dentro de `data/`.

Durante o desenvolvimento, `npm run dev` reinicia o servidor quando os arquivos Node mudam.

## Primeiro uso

- Em **Criar novo grupo**, preencha o nome do grupo e seu nome.
- Na visão geral, compartilhe o convite. Cada participante abre o link em seu dispositivo e entra com o próprio nome.
- Em **Nova despesa**, informe o valor, a descrição, quem pagou e quem divide a despesa.
- Em **Acertos**, confira as transferências sugeridas. Cada recebedor pode cadastrar os próprios dados Pix em **Pessoas**.
- O botão compartilhar usa o compartilhamento do navegador quando disponível; fora disso, copia o texto.

Os dados e grupos são compartilhados quando todos usam a mesma instalação acessível do Divida. Cada pessoa que entra cria uma identidade de participante vinculada ao cookie seguro do navegador. Um mesmo navegador só pode ter uma identidade por grupo. O navegador pode participar de grupos diferentes.

## Como o projeto está organizado

```text
Divida/
├── server.js                 Servidor HTTP, API, convites, sessões e permissões
├── src/
│   ├── schema.sql            Esquema e índices SQLite
│   ├── schema-mariadb.sql    Esquema para MariaDB
│   ├── database.js           Adaptador de banco local ou hospedado
│   └── icons.js              Mapeamento dos ícones Lucide usados na interface
├── public/
│   ├── index.html            Documento PWA
│   ├── app.js                Interface JavaScript e chamadas para a API
│   ├── styles.css            Identidade visual e layouts responsivos
│   ├── sw.js                 Cache apenas do app shell, sem dados de grupo
│   ├── manifest.webmanifest  Instalação da PWA
│   ├── icons.js              Ícones carregados pelo navegador
│   ├── icons/                Ícones PWA
│   └── fonts/                DM Sans local
├── scripts/database-info.js  Leitura dos totais do banco local
├── data/                     SQLite e chave local; não versionada
├── package.json
└── README.md
```

## Tecnologias

- Node.js com módulos ES e JavaScript moderno.
- HTTP do Node, sem Express. O cliente `mysql2` conecta ao MariaDB.
- `node:sqlite` para desenvolvimento local e MariaDB para produção, ambos com transações e chaves estrangeiras.
- HTML sem framework no navegador; CSS responsivo, sem build step.
- PWA com manifest, ícones instaláveis e service worker.
- DM Sans empacotada e ícones Lucide. Licenças incluídas no projeto.
- Sessão anônima em cookie `HttpOnly`, `SameSite=Lax`, com token aleatório armazenado apenas em forma de hash.
- Chave Pix cifrada com AES-256-GCM antes de entrar no banco. Convites também são armazenados como hash.
- Valores em centavos inteiros; o algoritmo mantém as somas exatas, inclusive quando a divisão deixa centavos restantes.

## API

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/session` | Grupos aos quais esta sessão tem acesso |
| `POST` | `/api/groups` | Criar grupo, administrador, sessão e convite |
| `POST` | `/api/invites/resolve` | Conferir se o convite existe e não expirou |
| `POST` | `/api/invites/join` | Entrar no grupo usando convite e nome |
| `GET` | `/api/groups/:id` | Participantes, despesas, saldos e transferências |
| `POST` | `/api/groups/:id/invites` | Criar convite novo (administrador) |
| `PATCH` | `/api/groups/:id/profile` | Alterar o próprio nome neste grupo |
| `POST` | `/api/groups/:id/expenses` | Registrar despesa |
| `PATCH` | `/api/groups/:id/expenses/:expenseId` | Editar despesa criada pelo usuário/admin |
| `DELETE` | `/api/groups/:id/expenses/:expenseId` | Excluir despesa criada pelo usuário/admin |
| `GET` | `/api/groups/:id/pix/:participantId` | Ver Pix de alguém no grupo autorizado |
| `PUT` | `/api/groups/:id/pix` | Salvar ou atualizar os próprios dados Pix |
| `DELETE` | `/api/groups/:id/pix` | Remover os próprios dados Pix |

As operações de alteração exigem JSON, sessão válida e origem igual à do servidor. Os endpoints de convite têm limite de tentativas. Os convites duram sete dias; são armazenados somente em hash, e até cinco convites ativos podem coexistir para um grupo.

## Configuração e implantação

O app funciona localmente sem arquivo `.env`. Em desenvolvimento, uma chave aleatória de 256 bits é criada em `data/.encryption-key`; faça backup dessa chave junto com o banco se precisar restaurar dados Pix. O diretório `data/` não deve ser publicado no Git ou servido pela web.

Em produção, use HTTPS e uma chave persistente fornecida pelo gerenciador de segredos:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Defina `DIVIDA_ENCRYPTION_KEY` com a saída de 64 caracteres hexadecimais e `NODE_ENV=production`. Guarde a chave fora do banco. **Sem a chave original, os campos Pix cifrados não podem ser lidos**; não regenere a chave ao restaurar o banco.

Na hospedagem com MariaDB, configure `DIVIDA_DB_HOST`, `DIVIDA_DB_NAME`, `DIVIDA_DB_USER` e `DIVIDA_DB_PASSWORD` como variáveis de ambiente. `DIVIDA_DB_PORT` é opcional e usa 3306. O servidor cria as tabelas do esquema `src/schema-mariadb.sql` no primeiro início. Não publique essas credenciais em arquivos acessíveis pela web.

O processo escuta em `0.0.0.0:3000` por padrão; configure `PORT`, `HOST` ou `DIVIDA_DB_PATH` se necessário. Ao usar proxy reverso, termine TLS no proxy e configure `TRUST_PROXY=1` somente se o proxy confiável controlar `X-Forwarded-Proto`. Não exponha o servidor diretamente à Internet por HTTP.

Para instalar no celular, abra a URL HTTPS no navegador, pelo menu de compartilhamento/escolha de aplicativos e selecione adicionar à tela inicial. Em localhost, Chrome e Edge podem permitir a instalação para desenvolvimento. O service worker guarda somente os arquivos públicos do app e não os dados das pessoas; alterações precisam de conexão.

Veja um resumo local do banco:

```bash
npm run db:info
```

## Permissões e privacidade

- O administrador cria/revoga convites; participante não se autentica como administrador apenas escolhendo um nome.
- Um membro pode alterar o próprio nome e Pix e editar/excluir despesas que registrou. O administrador pode editar/excluir as despesas do grupo.
- A API só retorna detalhes Pix para sessões já vinculadas ao grupo. Chaves não são colocadas em logs, listas ou cache público.
- A sessão dura 30 dias. Apagar dados do navegador pode remover o acesso daquela identidade; a pessoa pode entrar novamente pelo convite e criar outra identidade. O MVP ainda não oferece recuperação de identidade.
- Chaves Pix são informações fornecidas pelos participantes e não passam por consulta/validação bancária.

## Fora do MVP

Transferência ou cobrança Pix automática, confirmação de pagamento pelo banco, anexos de comprovante, regras de rateio por percentual ou valor, importação de extrato, aprovação de participante, recuperação de sessão, relatórios/exportação e edição de grupo.

## Créditos de interface

As referências visuais foram incluídas junto ao protótipo. O aplicativo usa o nome Divida. A fonte DM Sans tem licença OFL; Lucide usa a licença MIT. Leia os arquivos de licença desta pasta antes de redistribuir.
