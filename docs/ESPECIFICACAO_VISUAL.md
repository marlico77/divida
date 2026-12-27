# Reparte — Especificação de produto, UX/UI e desenvolvimento
**Versão:** 1.0 · **Plataforma:** Web responsiva + PWA · **Idioma:** português do Brasil

> Desenvolva um aplicativo mobile-first para dividir despesas entre pessoas sem cadastro de conta, e-mail obrigatório ou senha. Use as imagens deste pacote como referência visual. O nome Reparte é provisório. A marca deve ser azul, neutra, plana e profissional. **É proibido usar verde em qualquer ponto do produto**, inclusive ícones, indicadores de sucesso, saldo, badges, avatares, mensagens, carregamento e ilustrações. Sem degradês, neon, glassmorphism ou elementos decorativos desnecessários.

## 1. Conceito e objetivo

Reparte simplifica despesas compartilhadas em viagens, refeições, encontros e compras em grupo. Cada pessoa entra por convite ou código, informa seu nome e registra o que pagou. Para cada despesa, escolhe quem participou do rateio. O sistema calcula automaticamente o saldo de cada participante e propõe transferências para liquidar os valores com menos repasses. Cada recebedor pode registrar sua chave Pix, tipo de chave e banco; os demais consultam, copiam ou compartilham os dados e realizam a transferência no próprio banco.

O produto não é uma carteira digital nem um banco. No MVP, não movimenta dinheiro, não faz Pix automaticamente, não conecta contas bancárias e não confirma uma transferência pela rede Pix. A funcionalidade de compartilhamento deve indicar que os dados são informados pelo participante, não verificados pelo sistema.

## 2. Arquivos de referência

- `Reparte_Mobile_01.png`: início, visão geral e nova despesa.
- `Reparte_Mobile_02.png`: pessoas, acertos e dados Pix.
- `Reparte_Mobile_03.png`: entrada por convite, criação e cadastro Pix.
- `Reparte_Desktop.png`: comportamento de layout para desktop.
- `Reparte_Identidade_Visual.png`: tipografia, paleta, iconografia e componentes.
- `Reparte_Icone.png`: ícone quadrado, 512 × 512 px.
- `telas/`: 10 imagens individuais de referência (780 × 1688 px, base 390 × 844).
- `Reparte_Prototipo.html`: demonstração navegável local, autocontida, com exemplos, edição de dados, cálculo de divisão e compartilhamento quando suportado pelo navegador. Não é o sistema final. As pranchas são mockups visuais, não screenshots do HTML. A criação local substitui o grupo de exemplo e os dados não sincronizam entre dispositivos; na versão real, todos os grupos e participantes mantêm seus próprios dados.

## 3. Princípios de UX/UI

- Mobile-first: projetar para 360–430 px antes do desktop; testar de 320 px a 1920 px.
- Não exigir conta ou login tradicional. Sessão de convidado em dispositivo por grupo.
- Registrar uma despesa em poucos toques: valor, descrição, categoria, pagador e pessoas envolvidas.
- Apresentar saldo em linguagem clara: “Você tem a receber”, “Você tem a pagar” ou “Tudo acertado”.
- Mostrar explicitamente quem paga, para quem e quanto; não depender da cor para significar dívida ou crédito.
- Uma ação primária visível por contexto. Evitar menus escondidos para ações essenciais. Navegação inferior sempre com rótulos ao navegar dentro do grupo.
- Valores em BRL, com máscara de entrada e formatação pt-BR (R$ 1.234,56).
- Cards simples, bordas finas, sem sombras pesadas. Não utilizar fotos ou ilustrações aleatórias em telas financeiras.
- Campos com rótulo persistente, estados foco/erro acessíveis, texto de erro específico e legível.
- Área de toque mínima de 44 × 44 px (48 px recomendado), inclusive botões de ícone e checkbox; ícone pode ter 20–24 px dentro da área.
- Navegação por teclado, nomes acessíveis nos botões exclusivamente de ícone, foco visível e contraste WCAG AA. Respeitar preferências de movimento reduzido e safe-area de dispositivos.
- Não esconder controles principais ao abrir teclado; usar barra fixa/sticky apenas quando não sobrepuser conteúdo.

## 4. Identidade visual

### Nome e símbolo

Marca provisória: **reparte.** A versão de texto usa letras minúsculas, peso 700. Símbolo: duas setas horizontais em sentidos opostos, brancas sobre quadrado azul com cantos arredondados. Representa troca e acerto de valores. Gerar favicon e ícones PWA a partir de `Reparte_Icone.png` (192 px, 512 px e variante maskable com área de segurança; não cortar as setas). A escolha do nome não implica disponibilidade de marca ou domínio.

### Tipografia

DM Sans, com fallback: system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif. Preferir hospedar os arquivos de fonte localmente. Utilizar pesos 400 e 700 (500/600 opcionais caso a fonte seja disponibilizada).

| Elemento | Tamanho mobile | Peso | Linha |
|---|---:|---:|---:|
| Total principal, valor financeiro | 36–40 px | 700 | 1,15–1,30 |
| Título de página | 28 px | 700 | 1,15 |
| Título de seção | 18 px | 700 | 1,30 |
| Subtítulo/título de item | 15–17 px | 700 | 1,35 |
| Texto de corpo | 14–16 px | 400 | 1,45 |
| Rótulo de campo | 13–14 px | 700 | 1,35 |
| Botão | 14–16 px | 700 | 1,25 |
| Meta/informação secundária | 12–13 px | 400 | 1,40 |

Usar números tabulares para valores monetários. Desktop: título 32 px; valor principal 44–46 px.

### Paleta de cores (tons sólidos)

| Token | Hex | Aplicação |
|---|---|---|
| primary | #2454C6 | Botão principal, links, seleção, entrada e saldo a receber |
| primary-hover | #1C429D | Hover/press |
| navy | #192E60 | Card de total, texto em áreas destacadas |
| ink | #18243A | Texto principal |
| muted | #637087 | Texto secundário |
| bg | #F5F6FA | Fundo |
| surface | #FFFFFF | Cards, formulários, navegação |
| border | #E0E5EE | Bordas e divisores |
| soft-blue | #E9EFFF | Fundo selecionado e informativo |
| debit | #A63D22 | A pagar, erros e exclusão |
| soft-debit | #FDF0E6 | Fundo de alerta |
| icon-bg | #EDF0F5 | Fundo neutro dos ícones |
| light-on-navy | #CBD7F7 | Texto secundário no card azul escuro |

Estados de sucesso usam azul + ícone de check e texto; não usar verde. Avatares sólidos permitidos: azul claro #E4EAFF/texto #2948A4, lilás #F1E8FB/texto #7851A1, âmbar claro #FFEDDA/texto #995121, cinza-azulado #E8EDF5/texto #586C8D. Não gerar cores aleatórias que possam resultar em verde.

```css
:root {
  color-scheme: light;
  --font-family: "DM Sans", system-ui, sans-serif;
  --background: #F5F6FA;
  --surface: #FFFFFF;
  --primary: #2454C6;
  --primary-hover: #1C429D;
  --navy: #192E60;
  --text: #18243A;
  --muted: #637087;
  --border: #E0E5EE;
  --primary-subtle: #E9EFFF;
  --debit: #A63D22;
  --debit-subtle: #FDF0E6;
  --radius-card: 16px;
  --radius-button: 13px;
  --space-unit: 4px;
}
```

### Espaçamento, componentes e iconografia

- Grid base de 4 px; espaçamentos 8, 12, 16, 20, 24, 32.
- Margem horizontal mobile 20 px (16 px em telas estreitas); conteúdo mobile centralizado em até 580 px.
- Cabeçalho de 64–76 px; card 16 px de raio; card de destaque 20 px; botão 13 px; campo 12 px.
- Botão primário azul e texto branco; secundário branco com borda; terciário texto azul.
- Inputs com altura 48–52 px; valor em destaque 66 px. Não usar placeholder como rótulo.
- Navegação inferior de quatro itens: Visão geral, Despesas, Pessoas, Acertos; item ativo fundo azul claro e ícone azul.
- Ícones Lucide 20–24 px, stroke 1,8–2 px: House, ReceiptText, Users, ArrowLeftRight, Plus, Share2, Copy, Wallet, UserPlus, CreditCard, Pencil, ShoppingBasket, Utensils, Car, Trash2, Info, Check. Ícone com texto quando for ação ambígua.
- Não usar cartões excessivamente arredondados, brilhos, emojis como ícones, bordas em gradiente, balões decorativos ou excessos de badges.

### Layout desktop/tablet

- Até 767 px: tela única, cards empilhados, navegação inferior.
- 768–899 px: espaço de leitura centralizado, formularios com largura confortável e navegação inferior.
- A partir de 900 px: sidebar de 248 px, header branco, workspace com margem de 36 px e largura máxima de 1210 px. Resumo e despesas na coluna principal; participantes e convite na lateral.
- Formulários de despesa/Pix em área de até 650 px, centralizados. Não esticar inputs de ponta a ponta do monitor.

## 5. Telas e fluxo da aplicação

### 5.1 Início — meus grupos
Primeira visita: oferecer “Criar grupo” e entrada por código/link. Sem grupos, mostrar estado vazio simples, não inserir dados falsos. Visitas seguintes: listar grupos daquele dispositivo, nome, total, participantes e atividade. Botão criar grupo. Campo de código. A sessão de exemplo do protótipo é apenas para demonstração.

### 5.2 Criar grupo
Campos obrigatórios: nome do grupo (2–80 caracteres) e seu nome (1–60). Criar grupo, participante administrador e sessão de convidado em uma operação transacional. Gerar link de convite com token forte e código amigável; redirecionar para visão geral. Copiar/compartilhar convite via Web Share API quando disponível, senão clipboard. Permitir revogar e gerar outro convite.

### 5.3 Entrar no grupo
Link/código → prévia com nome do grupo (não expor chaves Pix antes de autorizar) → informar nome → entrar. Criar identidade de participante específica do grupo e sessão anônima. Se já houver sessão válida no dispositivo, oferecer “Continuar como [nome]”. Nome duplicado não concede identidade de outra pessoa; usar ID interno e distinção visual, não permitir escolher identidade alheia. Idealmente convidado novo precisa aprovação do administrador quando modo restrito estiver ativo. Explicar recuperação por convite individual/token de recuperação opcional; sem isso, perder armazenamento do dispositivo pode impedir a recuperação de identidade. Não usar e-mail ou senha obrigatória.

### 5.4 Visão geral
Nome do grupo, quantidade de participantes e despesas, compartilhar convite; total do grupo, sua parte, saldo do usuário; botões Nova despesa e Ver acertos; últimas despesas; navegar em Pessoas, Despesas e Acertos. Total e saldo atualizam após cada alteração válida.

### 5.5 Despesas e nova despesa
Listagem com descrição, pagador, categoria, valor, data (na versão final) e número de participantes. Filtros por pessoa, categoria e data opcionais. Ações de visualizar/editar/excluir conforme permissão. Formulário:
- Valor em BRL, obrigatório > 0, máximo configurável (validar no servidor).
- Descrição obrigatória, 1–120 caracteres.
- Categoria (Mercado, Alimentação, Transporte, Hospedagem, Lazer, Outros).
- Pessoa que pagou (preencher o usuário atual, permitir que admin registre em nome de outra pessoa conforme permissão).
- Data da despesa (default hoje, editável).
- Dividir entre: checkbox por participante, por padrão todos os participantes ativos no momento da criação. Pelo menos 1 selecionado.
- Preview do valor por pessoa e distribuição de diferença de centavos. Não arredondar cada quota independentemente a ponto de alterar soma.
- Botão Salvar despesa; proteção contra clique repetido/idempotência; feedback em azul.
- Editar/excluir recalcula os saldos. Antes de apagar, confirmar.
- Novos integrantes não devem ser incluídos retroativamente em despesas existentes sem ação explícita.

MVP: divisão igualitária por selecionados. Evolução opcional: valores exatos, porcentagens, pesos, múltiplos pagadores e comprovante de despesa.

### 5.6 Pessoas
Lista com nome/iniciais, total pago e estado do Pix (cadastrado, não cadastrado). Mostrar o convite e compartilhar. Admin pode adicionar participante manualmente, sem criar conta; quando a pessoa entrar, usar token individual de reivindicação/reconhecimento, não vincular apenas pelo nome. Usuário edita próprio nome e Pix. Participantes com gastos não podem ser removidos silenciosamente; permitir arquivar ou remover apenas quando não houver referência, conforme estado.

### 5.7 Seu Pix
Cadastro opcional: nome do titular/recebedor, banco, tipo de chave (CPF, CNPJ, celular, e-mail, aleatória), chave Pix. Validar formato coerente com tipo sem afirmar validação bancária. Exibir aviso de visibilidade restrita aos participantes autorizados. Para evitar dados sensíveis desnecessários, recomendar que usuário possa escolher chave aleatória. Nunca solicitar agência, conta, senha, token bancário ou credenciais. Usuário pode editar/remover o próprio Pix. Não exigir Pix para registrar despesa.

### 5.8 Acertos
Seu saldo (a pagar, a receber, zerado); lista de transferências sugeridas e saldo de cada participante. Card por transferência com remetente, destinatário, valor e botão Ver dados Pix. Exibir texto e sinal explícito, não cor isolada. Ordenação determinística. Se todos os saldos forem zero, estado vazio “Tudo acertado”. Compartilhamento de resumo texto, sempre sob iniciativa do usuário.

### 5.9 Dados para Pix
Nome de quem paga/recebe, valor, titular informado, banco, tipo e chave. Copiar chave Pix; botão copiar valor opcional; compartilhar dados via Web Share/clipboard. Se não existir chave, botão “Solicitar dados” (mensagem pré-preenchida). Explicar que o Pix é feito no banco, e conferir o destinatário antes de confirmar. Não apresentar “Confirmado pelo banco” ou gerar comprovante fictício. Valores e nomes do protótipo são fictícios.

### 5.10 Estados adicionais
Loading, erro de rede, acesso expirado, convite inválido/revogado, grupo sem despesas, grupo arquivado, falha de cópia, chave ausente e falta de permissão. Mensagens de sucesso em azul e de erro em vermelho. Se houver offline, indicar que alterações dependem de sincronização; nunca mostrar “Salvo” antes de confirmação ou fila local claramente sinalizada.

## 6. Regras e exemplo de cálculo

Armazenar dinheiro em **centavos inteiros** (BIGINT ou INTEGER com faixa definida), nunca float para valores financeiros. Cada despesa E tem valor V, pagador P e conjunto S de IDs participantes. Cada pessoa que pagou tem crédito bruto pelo total da despesa; cada pessoa selecionada tem quota de participação. Para divisão igual, base = floor(V/|S|), sobra = V mod |S|. Distribuir 1 centavo extra aos primeiros IDs em ordem estável (não aleatória), até a sobra acabar. A soma de quotas é exatamente V. Deixar claro no preview quando houver diferença de centavos. O pagador pode ou não participar da própria despesa.

Para cada pessoa:
- totalPago = soma das despesas em que é pagador.
- totalDevido = soma das quotas atribuídas a ela.
- saldo = totalPago − totalDevido.
- saldo positivo → receber; saldo negativo → pagar; zero → acertado.
- Invariante: soma de todos os saldos é zero.

### Transferências sugeridas

Separar devedores (saldo negativo, usar módulo) e credores (saldo positivo), ordenar por valor decrescente e ID para desempate. Usar algoritmo greedy: transferir min(dívida atual, crédito atual); reduzir ambos, avançar quando zerar; repetir até todos zerarem. Produz uma lista simples com até N−1 movimentos para N participantes com saldo diferente de zero; não prometer mínimo matemático global em todos os casos. Nada de transferências de valor zero ou para si mesmo.

```text
para cada despesa:
  pago[pagador] += valorCentavos
  base, sobra = divmod(valorCentavos, quantidadeSelecionados)
  para i, participante em IDs ordenados:
    devido[participante] += base + (i < sobra ? 1 : 0)
saldo[id] = pago[id] - devido[id]

enquanto houver devedor e credor:
  valor = min(devedor.restante, credor.restante)
  sugerir(devedor.id, credor.id, valor)
  devedor.restante -= valor
  credor.restante -= valor
  descartar os zerados
```

### Cenário de aceite

Grupo Fim de semana, 3 pessoas, todas participam de todas as despesas:
| Despesa | Pagador | Valor |
|---|---|---:|
| Compras do mercado | Marlon | R$ 180,00 |
| Almoço de sábado | Júlia | R$ 120,00 |
| Estacionamento | Marlon | R$ 60,00 |
| Sobremesa | Júlia | R$ 30,00 |
| Bebidas | Pedro | R$ 30,00 |
| **Total** | | **R$ 420,00** |

| Pessoa | Pago | Quota | Saldo |
|---|---:|---:|---:|
| Marlon | R$ 240,00 | R$ 140,00 | + R$ 100,00 |
| Júlia | R$ 150,00 | R$ 140,00 | + R$ 10,00 |
| Pedro | R$ 30,00 | R$ 140,00 | − R$ 110,00 |

Transferências sugeridas: Pedro → Marlon R$ 100,00; Pedro → Júlia R$ 10,00. Nenhum outro pagamento necessário. Se registrar pizza de R$ 89,90 entre três pessoas, quotas calculadas: 29,97 + 29,97 + 29,96 = 89,90.

### Pagamentos registrados (evolução opcional)
Para permitir marcação manual, criar entidade de repasse confirmado pelo usuário, separada das despesas. Pagador informa valor/data; recebedor pode confirmar recebimento. O saldo restante precisa contabilizar os repasses registrados e não se confundir com sugestões. Histórico e revisões; nenhum status deve sugerir confirmação bancária. Não incluir se o escopo MVP for apenas cálculo e compartilhamento.

## 7. Arquitetura sugerida (não obrigatória)

- Frontend: React + TypeScript + Vite, CSS Modules ou Tailwind com design tokens próprios; componentes acessíveis.
- Backend: Node.js + TypeScript (Fastify/Express) ou framework equivalente. Supabase/PostgreSQL como alternativa de persistência, com regras de acesso por grupo; manter operações sensíveis no backend. Escolha conforme stack da equipe, não é exigência.
- Banco: PostgreSQL. Transações para criar grupo e membro, atualizar despesa/quotas, registrar pagamentos. Valores e quotas no banco em centavos.
- Sincronização: revalidar em foco e após mutação; WebSocket/subscription opcional para atualização simultânea. Conflitos por versão de registro e idempotency keys.
- PWA: HTTPS, manifest, service worker para app shell/assets, ícones 192/512, maskable, theme_color #192E60, background_color #F5F6FA, display standalone, start_url adequado. Não cachear respostas Pix/convites ou dados de grupo de modo público. A instalação depende do navegador; oferecer instrução discreta e contextual, não modal bloqueante.
- Operações financeiras exigem conexão no MVP; se offline, exibir estado e preservar somente rascunho de despesa não sensível, nunca afirmar que o servidor salvou. Cache de app shell não torna os dados compartilhados automaticamente disponíveis offline.

### Modelo de dados mínimo

| Entidade | Campos principais |
|---|---|
| groups | id UUID, name, created_at, archived_at, version |
| invites | id, group_id FK, token_hash, short_code_hash, expires_at, revoked_at, created_at |
| participants | id UUID, group_id FK, name, role (admin/member), status, created_at |
| guest_sessions | id, participant_id FK, token_hash, expires_at, revoked_at, created_at |
| pix_details | participant_id PK/FK, holder_name, bank_name, key_type, key_encrypted, updated_at |
| expenses | id UUID, group_id FK, payer_id FK, created_by FK, description, category, amount_cents, date, version, created_at, updated_at |
| expense_shares | expense_id FK, participant_id FK, share_cents, PK composta |
| audit_events | id, group_id FK, actor_id, action, entity_id, occurred_at (sem chave Pix nos logs) |

Opcional: settlements (repasse manual) e receipt_attachment. Validar que pagador, participantes e despesa pertencem ao mesmo grupo. Índices por group_id/expense_id; FKs e restrições de valor positivo e quotas que somam exatamente a despesa (verificar em transação).

### Contratos indicativos de API

- POST /groups — cria grupo e sessão do administrador.
- POST /invites/resolve — verifica código e retorna prévia limitada.
- POST /invites/join — nome + token, cria participante e sessão autorizada.
- GET /groups — lista grupos acessíveis pela sessão do dispositivo.
- GET /groups/:id — resumo de grupo e sua identidade.
- POST /groups/:id/invites — gera convite (admin).
- GET/POST /groups/:id/expenses — listar/criar.
- PATCH/DELETE /groups/:id/expenses/:expenseId — editar/excluir com versão e permissão.
- GET /groups/:id/participants — listar.
- PATCH /groups/:id/participants/me — editar próprio perfil.
- PUT/DELETE /groups/:id/participants/me/pix — cadastrar/remover dados Pix.
- GET /groups/:id/settlements — saldos e sugestões computadas no backend.
- GET /groups/:id/participants/:participantId/pix — somente sessão autorizada e destinatário permitido naquele grupo.

Erros com código e mensagem apropriada; não vazar nomes, chaves, IDs secretos ou detalhes internos em mensagens de erro.

### Segurança, privacidade e anonimato de conta
Sem conta tradicional não significa sem autenticação. Token de sessão aleatório, forte, vinculado ao participante e grupo; cookie HttpOnly/Secure/SameSite e proteção CSRF conforme arquitetura. Alternativa equivalente: sessão anônima autenticada e autorização por grupo. Backend verifica permissões a cada requisição; jamais confiar em IDs do frontend. Não permitir impersonação pelo nome.
- Convite de alta entropia e código curto sujeito a rate limiting, expiração e revogação; não fazer lookup público ilimitado.
- Administrador gerencia convites, membros e despesas conforme política explícita. Membro registra suas despesas, edita próprio perfil/Pix; só altera despesas que criou ou recebeu permissão.
- Criptografar chaves Pix em repouso, restringir acesso, usar HTTPS, excluir de logs/analytics e caches públicos. Chaves são dados informados, não consultados no banco.
- Não revelar chave Pix em lista pública nem em prévia de convite. Compartilhamento acionado e autorizado pelo usuário.
- Sanitizar inputs, evitar XSS, usar parâmetros preparados e limites de requisições. CORS restrito. Não guardar segredos de servidor no frontend.
- Implementar exclusão e retenção configuráveis, tela de privacidade clara, remoção do Pix e opção arquivar/remover grupo com confirmação. Não confundir a permissão de entrada por convite com permissão para alterar identidade de outros membros.
- Dados de teste devem ser fictícios. Não usar as chaves de exemplo para pagamentos.

## 8. Checklist de implementação e aceite

### Funcional
- [ ] Entrada com nome e convite/código, sem cadastro tradicional.
- [ ] Criação de múltiplos grupos, persistência por dispositivo e acesso isolado.
- [ ] Convites compartilháveis, sessão anônima e controle de permissões.
- [ ] Criar, editar e excluir despesas com participantes selecionados.
- [ ] Totais, quotas, saldos e repasses recalculados no servidor.
- [ ] Caso de R$ 420,00 reproduz exatamente os dois repasses esperados.
- [ ] Caso de divisão com diferença de centavos não perde nem cria dinheiro.
- [ ] Pagador não participante, grupo com um participante, grupo vazio, nome duplicado, novo participante sem alteração retroativa, despesas editadas/excluídas.
- [ ] Pix opcional, copiar chave, ausência de chave, compartilhar dados/valores.
- [ ] Nenhum dinheiro movimentado pelo MVP.
- [ ] Erros de rede e permissão tratados; sem duplicação por clique.
- [ ] PWA instalável em navegadores compatíveis e app shell responsivo.

### Visual e acessibilidade
- [ ] Aparência coerente com as referências e tokens.
- [ ] **Zero verde** inclusive estados positivos e controles nativos (definir accent-color azul).
- [ ] Zero degradês, neon ou ilustrações decorativas.
- [ ] DM Sans; ícones de traço consistentes; numerais claros.
- [ ] Mobile 320, 360, 390, 430 px; tablet 768; desktop 1024, 1440 px.
- [ ] Sem overflow horizontal, texto cortado, botões sobrepostos ou ações escondidas pela barra inferior.
- [ ] Teclado, leitores de tela, contraste, foco, estados de desabilitado, erro, carregamento.
- [ ] Data e moeda localizadas, acessibilidade de valores positivos/negativos (texto + sinal).
- [ ] Testar compartilhamento/cópia e instalação nos navegadores que suportam essas APIs.

## 9. Instrução para a IA desenvolvedora

Leia esta especificação e as imagens. Implemente as telas em um projeto responsivo com componentes reutilizáveis, design tokens e dados de exemplo apenas no ambiente de desenvolvimento. O HTML serve de referência e demonstração; não reutilize sua sessão simulada, acesso irrestrito aos participantes ou armazenamento local como autorização real. Implemente backend e banco para sincronização entre dispositivos, sem login tradicional, seguindo o modelo de sessão convidada. Use centavos inteiros e implemente testes automatizados antes de declarar o cálculo pronto. Entregue README de instalação, configuração de ambiente sem segredos, migrations, testes, manifesto e service worker, e um resumo das decisões técnicas. Priorize MVP de cálculo e compartilhamento de Pix, sem integrar pagamentos automáticos. Preserve a cor azul e o desenho mobile-first. Não adicione verde sob nenhuma circunstância.
