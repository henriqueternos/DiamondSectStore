# Diamond Sect — loja de ternos e joias em prata 925

Site estático (HTML + JavaScript puro, sem build), pronto para o **GitHub Pages**.
Dados no **Firestore**, imagens e vídeos no **Cloudinary**, painel de administração em `/admin`.

## Como testar agora (modo demonstração)

Os módulos JavaScript não funcionam abrindo o arquivo direto (`file://`). Rode um servidor local:

```bash
cd diamond-sect
python3 -m http.server 8000
```

Abra `http://localhost:8000` (loja) e `http://localhost:8000/admin/` (painel).
Enquanto `js/config.js` estiver vazio, tudo funciona com dados de exemplo e **o que você alterar fica só no seu navegador**.

## Estrutura

```
index.html            vitrine (rotas por hash: #/c/ternos, #/p/produto…)
admin/index.html      painel
js/config.js          ÚNICO arquivo de configuração (Firebase + Cloudinary + e-mails admin)
js/core/              repo.js (banco), firebase.js, cloudinary.js, router, cart, ui, utils
js/services/          catalog.js — regras de categorias, produtos, site e pedidos
js/store/             vitrine (layout + views)
js/admin/             painel (auth, formulários, views)
data/seed.json        dados de exemplo
firestore.rules       regras de segurança do Firestore
assets/demo/          fotos de exemplo (pode apagar depois de subir as suas)
```

Toda tela fala com `services/catalog.js`, que fala com `core/repo.js`. Trocar de banco no futuro = mexer só no `repo.js`.

## 1. Firebase (Firestore + login)

1. [console.firebase.google.com](https://console.firebase.google.com) → **Adicionar projeto**.
2. **Build → Firestore Database → Criar banco** (modo produção; região `southamerica-east1`).
3. **Build → Authentication → Começar → Google → Ativar.**
4. **Configurações do projeto (engrenagem) → Seus apps → Web `</>`** → registre o app e copie o `firebaseConfig` para `js/config.js`.
5. Entre uma vez em `/admin/` com o Google. A tela de **acesso negado** mostra o seu **UID**. Copie.
6. Cole o UID em `adminUids` no `js/config.js` **e** no `firestore.rules` (troque `COLE-SEU-UID-AQUI`).
7. **Firestore → Regras**: cole o conteúdo de `firestore.rules` e **Publicar**.
8. **Authentication → Settings → Authorized domains** → adicione `SEU-USUARIO.github.io`.

> A `apiKey` do Firebase pode ficar pública: quem protege os dados são as regras do passo 5.
> O painel só aceita login com **Google** (herda a verificação em 2 etapas da sua conta). Sem UID cadastrado, ninguém entra.

## 2. Cloudinary (imagens e vídeos)

1. Crie a conta em [cloudinary.com](https://cloudinary.com) e anote o **Cloud name** (no painel principal).
2. **Settings → Upload → Upload presets → Add upload preset**: *Signing mode* = **Unsigned**. Salve e copie o nome do preset.
3. Em `js/config.js`: `cloudName` e `uploadPreset`.

As fotos são enviadas do painel direto para o Cloudinary e entregues já otimizadas (formato e qualidade automáticos). Fotos grandes de celular são reduzidas antes do envio.

## Segurança (camadas)

| Camada | Onde |
|---|---|
| Regras do Firestore: negado por padrão, só o seu UID escreve, todo dado é validado (tipos, tamanhos, limites) | `firestore.rules` |
| Painel falha fechado: sem UID autorizado ninguém entra | `js/config.js` → `adminUids` |
| Login só com Google (senha desligada por padrão) | `allowPasswordLogin` |
| Logout automático por inatividade | `idleMinutes` |
| App Check (reCAPTCHA v3): só o seu site fala com o banco | `appCheckSiteKey` + console |
| Histórico imutável de tudo que foi criado/editado/excluído | Painel → Segurança |
| Troca de endereço de carteira exige confirmação explícita | Painel → Pagamentos |
| CSP, anti-iframe (clickjacking), links e textos sempre escapados | HTML e `js/core/utils.js` |
| Pedidos: validação nas regras, isca anti-robô e intervalo entre pedidos | `firestore.rules`, sacola |
| Bloqueio progressivo de tentativas de login | `js/admin/auth.js` |

O painel **Segurança** mostra o que está ligado e lista o que só você pode ativar nos consoles (2FA do Google e do GitHub, App Check em “Impor”, restringir a chave de API ao seu domínio, preset do Cloudinary restrito).
**Nenhum site é 100% inviolável.** Estas camadas tornam o ataque muito mais difícil. A mais importante é a conta Google com 2 etapas e o GitHub com 2FA, porque quem controla essas contas controla o site.
Se uma tela ficar bloqueada por causa da CSP (meta no `index.html` e `admin/index.html`), o console do navegador mostra qual endereço liberar.

## Área do cliente (login opcional)

O cliente pode comprar **sem conta**, ou entrar/criar conta na própria loja (ícone de pessoa no topo ou no passo do pagamento). Com conta ele tem: **Meus pedidos** com o andamento (Recebido → Confirmado → Pago → Enviado → Entregue), dados e endereço salvos que preenchem o checkout, e **sacola sincronizada** entre aparelhos. Também pode **excluir a própria conta** (LGPD).

Para ativar no Firebase → Authentication → Sign-in method: **E-mail/senha** e **Google** (o Google você já ativou para o painel). Em `js/config.js` → `customerLogin` liga/desliga cada método.
- **Apple:** exige conta Apple Developer (paga), um Services ID e uma chave. Siga *Firebase → Authentication → Apple*. Só depois troque `apple: false` para `true`.
- Contas de cliente **nunca** entram no painel: o admin é só o seu UID.
- Você passa a guardar dados pessoais de clientes: publique uma política de privacidade na loja. Os pedidos continuam registrados mesmo se a conta for excluída.
- Para evitar cadastros falsos em massa, ligue o **App Check** (seção Segurança).

## Pagamentos (cripto e outros)

Painel → **Pagamentos**. Vêm 8 vagas prontas (BTC, ETH, USDT TRC-20 e ERC-20, USDC, SOL, LTC e “Outra criptomoeda”), **todas desativadas e sem endereço**. Preencha o endereço, a rede, QR Code e instruções, defina um desconto se quiser e ative quando quiser. Só aparece para o cliente o que está ativo **e** com endereço. Dá para criar quantas formas quiser (também Pix ou outras).
No fim do pedido, o cliente vê rede, endereço com botão copiar, QR e instruções. O valor em cripto é confirmado por você no WhatsApp, porque depende da cotação.

## Aparência e animações

Painel → **Configurações → Aparência**: cores, ligar/desligar animações, mostrar/ocultar seções da home e editar o texto do selo 925. As animações (revelação ao rolar, parallax, barra de progresso, cabeçalho que esconde) respeitam o “reduzir movimento” do sistema do visitante.

## 3. Publicar no GitHub Pages

1. Crie um repositório e envie **todo o conteúdo desta pasta** (inclusive `.nojekyll`).
2. **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
3. Loja: `https://SEU-USUARIO.github.io/NOME-DO-REPO/` · Painel: `.../admin/`

## 4. Primeiro uso do painel

1. Entre em `/admin/` → **Configurações → Importar dados de exemplo** (opcional, para ver a loja preenchida).
2. **Configurações**: informe o **WhatsApp da loja** (os pedidos chegam nele), Instagram, logo e texto do “Sobre”.
3. **Categorias**: crie coleções e subcategorias. Cada uma pode ter imagem do cartão da home e **imagem ou vídeo** no topo da página.
4. **Produtos**: fotos (a primeira é a capa), **vídeos** (envio direto ou link do Cloudinary), preço, estoque, tamanhos e características. Nas listas, cada card tem **Visualização rápida** (fotos e vídeos em tela cheia sem sair da página). Na página do produto, o cliente passa o mouse na foto para ver a **lupa**, clica para abrir em **tela cheia com zoom** e vê os vídeos na mesma galeria.
5. **Vídeo da marca** (menu do painel): vídeo de apresentação no início da home. Toca mudo ao fundo e o cliente clica em “Assistir ao filme” para ver em tela cheia com som. Pode ficar no topo (no lugar dos destaques) ou logo abaixo deles.
6. **Destaques da home**: imagens ou vídeos do topo da página inicial; com mais de um, passam sozinhos.
7. **Pedidos**: acompanhe e mude o status. O cliente finaliza pela sacola e o pedido segue para o seu WhatsApp.

## Dados no Firestore

| Coleção | Conteúdo |
|---|---|
| `categories` | `name, slug, parentId, description, order, active, showOnHome, cardImage, hero{type,url,title,subtitle}` |
| `products` | `name, slug, categoryId, price, oldPrice, stock, short, description, images[], videos[], sizes[], specs[{k,v}], badge, featured, active` |
| `settings/site` | marca, contatos, logo, texto do Sobre, `heroSlides[]` e `brandFilm{enabled,url,poster,kicker,title,text,ctaLabel,placement,autoplay}` |
| `orders` | `customer, items[], total, status, createdAt, payment, uid` |
| `customers/{uid}` | perfil do cliente (nome, WhatsApp, endereço) — só o dono lê/escreve |
| `carts/{uid}` | sacola salva do cliente — só o dono |

## Limites conhecidos

- **Pagamento e frete** são combinados pelo WhatsApp (não há gateway de pagamento).
- O **estoque não baixa sozinho** com os pedidos; você ajusta no painel ao confirmar a venda.
- **Apagar produto não apaga o arquivo** no Cloudinary (isso exige chave secreta, que não deve ficar no site). Limpe pela Media Library quando quiser.
- Vídeos de produto: só funcionam enviados pelo painel (Cloudinary) ou com link `res.cloudinary.com`; YouTube/Vimeo são bloqueados pela política de segurança do site. Para o campo `videos` valer no Firestore, **publique de novo o `firestore.rules`**.
- Vídeos: use arquivos curtos (até ~15 s) e leves. O plano gratuito do Cloudinary limita o tamanho do vídeo.
- As rotas usam `#` para funcionar no GitHub Pages; por isso o Google indexa menos as páginas de produto do que um site com servidor.
