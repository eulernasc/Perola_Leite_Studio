# Pérola Leite Studio

Protótipo administrativo mobile-first para a nail designer Pérola Leite Studio.

## Estado do projeto

- **Branch de testes:** `desenvolvimento`.
- **Branch principal:** `main`, com a interface aprovada; integração Firebase pendente.
- **Dados:** somente no `localStorage` do navegador. Não há backend, autenticação real ou sincronização entre aparelhos.
- **Hospedagem:** GitHub Pages deve usar **Deploy from a branch**, branch **main**, pasta **/(root)**. A troca da fonte de publicação precisa ser confirmada nas configurações do repositório. O site permanece em demonstração até a integração segura.
- **Design:** off-white, nude, rosé suave e dourado. A logomarca dourada exibida nesta versão é uma representação tipográfica temporária, até integrar o arquivo original.

## Funcionalidades do protótipo

1. Visão geral com indicadores da agenda e dos recebimentos.
2. Agenda diária e semanal, horário ocupado, confirmação, remarcação, cancelamento, conclusão e bloqueio de horário.
3. Cadastro de clientes com nome, CPF validado, telefone e endereço, busca por nome ou CPF.
4. Cadastro, edição, desativação e exclusão condicionada ao histórico dos serviços e complementos.
5. Foto opcional em serviços e complementos com upload, compressão, prévia e remoção (armazenamento local limitado).
6. Complementos com valor, duração extra, quantidade e vínculo a serviços.
7. Conclusão de atendimento com pagamento integral, parcial, misto ou pendente.
8. Financeiro separado em recebimentos, contas a receber e despesas.
9. Relatório mensal com resumo, detalhes cronológicos, nome, CPF, endereço, serviço, formas de pagamento, datas e valores.
10. Exportação CSV, visualização para imprimir/salvar PDF e backup JSON.

## Identidade visual e instalação PWA

A identidade do protótipo utiliza off-white, nude, rosé e dourado, com **borboleta dourada** no símbolo do estúdio. Os arquivos `assets/brand-icon.svg` e `assets/social-preview.svg` são as fontes editáveis. O workflow `assets.yml` gera os PNGs usados como favicon, ícone instalado e miniatura do WhatsApp. A imagem de compartilhamento é configurada com meta tags Open Graph no `index.html`.

Acesse o site em HTTPS e use **Instalar aplicativo** na Visão geral ou em Configurações. No Android/Chrome, confirme a solicitação do navegador; no iPhone/Safari, use Compartilhar > Adicionar à Tela de Início. Um service worker mantém os recursos públicos do aplicativo disponíveis no cache para abertura sem rede em cenários compatíveis.

**A instalação NÃO cria um banco de dados, login nem sincronização.** Os registros ainda ficam apenas no armazenamento local do navegador/perfil. Utilize somente clientes fictícias até implementarmos autenticação e armazenamento seguro.

Os seletores de mês e dia usam o calendário personalizado do estúdio; seleção de foto e checkboxes também têm aparência própria.

## Cadastro para clientes — página separada em demonstração

- **URL pública:** `https://eulernasc.github.io/Perola_Leite_Studio/cadastro.html`
- Página independente, sem menu administrativo, sem criação, edição ou cancelamento de agendamentos, sem links para o painel, com campos de nome, CPF, telefone, rua, número, bairro, cidade, UF e complemento.
- A interface valida CPF e telefone e permite testar o preenchimento com dados fictícios.
- **Agora salva os cadastros fictícios em uma fila local** (`localStorage`) e o painel ADM importa essa fila quando aberto, atualizado ou quando a página pública registra em outra aba. O cadastro aparece em **Clientes** no mesmo navegador e perfil, sem Firebase.
- **Desativar cliente:** impede novos agendamentos sem remover cadastro ou histórico; é reversível pelo botão **Ativar**.
- **Excluir definitivamente:** remove o cadastro mesmo com histórico. Apaga os dados pessoais da cliente dos agendamentos e comprovantes internos vinculados, preservando horários, serviços, valores e totais financeiros sem identificação pessoal. Exige confirmação específica e não permite restaurar; backups antigos feitos pelo usuário não são alterados.
- Cadastros enviados por outro aparelho, outro perfil do navegador ou pela versão PWA com armazenamento isolado não aparecem no ADM nesta fase. Não use dados reais.
- O site administrativo continua **público e sem login** nesta versão. A ausência de links administrativos na página pública não impede que alguém conhecendo o endereço abra o painel; o acesso administrativo só será protegido com autenticação e regras de backend.
- Para permitir que clientes façam cadastros em aparelhos diferentes e os dados apareçam no painel da dona, será indispensável conectar um banco de dados com controles de acesso (etapa Firebase, ainda não implementada).
- O cadastro aparece em **Clientes > Página de cadastro (teste)** e também em **Configurações**.
- Os campos dos formulários foram ampliados no iPhone para evitar zoom automático do Safari (sem bloquear zoom manual).
- A rolagem horizontal da agenda no celular recebeu um ganho moderado de 22% para deixar a navegação mais ágil, sem interferir nos gestos verticais.

## Como testar

Com o repositório aberto na branch `main`, rode um servidor HTTP local para evitar restrições do navegador ao abrir arquivos diretamente:

```bash
python -m http.server 8000
```

Abra `http://localhost:8000`. Após configurar Settings > Pages > Deploy from a branch > main > /(root) > Save, a publicação do GitHub Pages ocorrerá pela branch, de forma independente dos testes do Actions.

Fluxo sugerido: cadastre uma **cliente fictícia**, agende o serviço e um complemento, abra o atendimento pela agenda, conclua e registre o recebimento. Confira depois Financeiro e Relatórios. Teste pagamentos em duas formas e um saldo pendente.

Para validar sintaxe e regras essenciais, com Node 22:

```bash
node --check data.js
node --check app.js
node --check forms.js
node tests/smoke.js
```

## Proteção de dados e limitações importantes

**Esta é uma versão de demonstração sem controle de acesso.** Não cadastre pessoas reais nem informações confidenciais. CPF, endereço e lançamentos ficam neste navegador, podem ser vistos por qualquer pessoa com acesso ao aparelho/perfil e podem desaparecer ao limpar os dados do navegador. Não são compartilhados automaticamente entre dispositivos.

O navegador pode limitar a quantidade de fotos e registros. Faça backups com frequência em Configurações. Para uso real será necessário implementar autenticação, autorização no backend, banco persistente (por exemplo, Firebase), políticas de acesso, armazenamento seguro de imagens, backups e critérios de LGPD.

A exportação PDF usa o recurso nativo de impressão do navegador (escolha “Salvar como PDF”), e não substitui nota fiscal ou escrituração.

**Não utilizar Work para o frontend.** O Work foi reservado pelo usuário exclusivamente para uma eventual etapa de banco de dados.

## Próximos passos

Integrar Firebase, autenticação e regras de acesso, validar migração e sincronização com dados fictícios, e somente depois liberar o uso com dados reais. A interface aprovada está na main; a branch desenvolvimento foi preservada.

### Consulta pública de agendamento (demonstração)
Na página de cadastro, a cliente pode abrir o modal **Consultar meu agendamento** e informar um CPF fictício cadastrado no mesmo navegador/perfil. A consulta retorna saudação com o primeiro nome e os detalhes dos atendimentos futuros agendados ou confirmados vinculados ao cadastro: data, horário, serviço, complementos, duração e valor previsto quando disponíveis, sem exibir a agenda geral, horários livres ou permitir alterações. Não há proteção real de dados no armazenamento local; não use dados reais. Para produção, implementar consulta restrita no backend Firebase e verificação de identidade antes de disponibilizar o recurso entre aparelhos.

Quando houver apenas um agendamento, os detalhes ficam visíveis. Com dois ou mais, os cards começam recolhidos (data, hora, serviço, valor e status); tocar no card exibe detalhes e recolhe o anterior.

## Integração administrativa Firebase (etapa inicial)
A main utiliza Authentication por e-mail e senha, UID autorizado e Firestore perola-leite-studio. Os registros ficam em studio/admin/records, separados por entidade, com controle de revisão transacional. No primeiro login, se o banco estiver vazio, escolha catálogo inicial ou migração explícita com backup dos dados locais. Não há gravação de dados da nuvem no localStorage; conexão obrigatória. Alterações concorrentes não sobrescrevem a revisão anterior. Em caso de erro, exporte a recuperação antes de recarregar. A página pública ainda é demonstração independente; não compartilhe para dados reais. Não habilite cobrança sem aprovação. As regras em firestore.rules reproduzem as regras iniciais publicadas manualmente; não foram implantadas pelo GitHub. Valide login, gravação e sincronização com dados fictícios antes da produção.

## Backend público preparado — NÃO ATIVADO
A consulta continua planejada apenas com CPF, que não autentica a identidade. O backend em functions/ retorna somente a projeção dos próximos atendimentos da cliente (primeiro nome, serviço, complementos, duração, data, hora, status e valor previsto). Não há leitura pública direta do Firestore. Cadastro novo é transacional; CPF já existente não é sobrescrito e recebe resposta neutra. App Check obrigatório e limites por IP/janela e por operação/dia; configure limpeza TTL de publicRate.expiresAt, monitore abuso e custos. Para ativar, autorizar Blaze, configurar App Check Web (reCAPTCHA Enterprise, domínio eulernasc.github.io), criar segredo PUBLIC_RATE_KEY com valor aleatório forte via CLI, instalar dependências, publicar índices e Functions, testar emulador e ambiente real com dados fictícios, depois integrar public-cloud.js e formulários async sem fallback local. Regras admin-only permanecem inalteradas. Não usar dados reais na página pública até validar segurança. O código da página pública continua em demonstração até essa ativação.

## Integração Spark + Cloudflare
Publicar firestore.rules da main no console. Worker: copiar worker.mjs integralmente no editor do serviço curlyperola-leite-api-field-55cf, mantendo FIREBASE_EMAIL e FIREBASE_PASSWORD como Secrets. Não publicar as Functions (alternativa Blaze não utilizada). A API usa token Firebase da conta técnica e nunca lê o painel privado; limite aproximado por IP compartilhado e limite global transacional de 300 operações/dia (256 slots fixos, sem acumular documentos). O painel sincroniza a projeção mínima por CPF normalizado e hash, atomicamente com a revisão administrativa; regra bloqueia projeção desatualizada. Novos cadastros entram em fila e são importados quando o ADM estiver conectado; duplicatas não alteram cadastros existentes. A consulta CPF não autentica identidade. Testar regras, limites, consulta e cadastro em aparelhos separados, inclusive após finalização, antes de liberar uso real. A página pública não usa fallback local.

## Revisão de entrega (v19)
A página confirma apenas o recebimento da solicitação, com orientação de cadastro existente e atalho para consulta. A mesma resposta é usada para CPF novo e existente, sem revelar duplicidade; o ADM deduplica. A API Spark + Cloudflare permanece sem alterações. Os avisos antigos de demo/local foram substituídos por informações corretas; o aviso de validação fica discreto até conferir o ambiente real. O workflow de segurança usa somente o projeto fictício demo-perola-rules, com testes de acesso administrativo, restrições da API, fila, projeção desatualizada e limites. Não executa deploy nem acessa dados reais. Antes de liberar, conferir regras efetivamente publicadas, remover registros de teste pelo ADM e verificar financeiro (histórico/estornos), exportar backup e confirmar com o estúdio. CPF sozinho não autentica identidade; a consulta permite a quem conheça um CPF válido ver os próximos horários e detalhes mínimos, sujeita a limites.

## Versão 20 — verificação de CPF existente
O índice mínimo em publicAppointments mantém um marcador registered:true para todo CPF cadastrado, inclusive sem atendimento ou desativado; nesses casos não inclui nome nem detalhes. Um marcador de versão é atualizado pelo ADM junto com a revisão. O Worker v2 verifica o índice antes de criar e responde already_registered, submitted ou pending. A fila usa ID determinístico para impedir reenvio enquanto aguarda importação, e o ADM continua deduplicando na transação. Para ativar, atualizar o Worker copiando worker.mjs, fechar abas antigas do ADM e abrir a versão nova conectada, que sincroniza o índice. Não são necessárias novas permissões. O retorno confirma envio, não conclusão da importação. A resposta de CPF existente permite verificar existência de cadastro mediante CPF, com o limite de tentativas já configurado; decisão explícita do solicitante. Testar com CPF cadastrado sem agendamento, CPF novo, reenvio e consulta após finalização.

## Entrega — versão 21
Fluxos funcionais validados pelo operador em 02/12/2026 e testes de regras em emulador aprovados na V20. Avisos de demonstração removidos da interface conectada. Compartilhamento utiliza URL de convite versionada e PNG da identidade visual em novo caminho, com metadados Open Graph correspondentes. A imagem deve ser testada em novo envio no WhatsApp; o cache é externo. Nenhuma alteração de regras, credenciais, catálogo ou banco nesta versão. Antes da entrega efetiva, exportar backup pelo ADM, estornar recebimentos de teste, excluir agendamentos de teste e então remover clientes fictícios, verificar totais e exportar novo backup. A exclusão de cliente sozinha preserva histórico financeiro; não apagar registros reais. O CPF sozinho não autentica identidade; permanece risco de consulta indevida e enumeração, apesar de limites. O estúdio deve informar finalidade, contato e política de tratamento de dados e revisar acesso antes da utilização real.
