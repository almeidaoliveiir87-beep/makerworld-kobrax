# MakerWorld → Kobra X

Extensão gratuita para **Chrome** e **Edge** que coloca o botão **Baixar pro Anycubic Slicer** na página de cada modelo do [MakerWorld](https://makerworld.com).

Hoje, quando você baixa um arquivo do MakerWorld e abre no Anycubic Slicer Next, ele vem configurado para impressora Bambu, e as configurações se perdem quando você troca para a Kobra X. Com a extensão, o arquivo já baixa pronto para a **Anycubic Kobra X (bico 0,4)**.

**Fica como o autor fez:**
- as cores de cada slot
- as placas
- o suporte, o preenchimento e as paredes
- o brim e os ajustes de cada peça

**Passa a ser da Kobra X:**
- a impressora
- os filamentos (Bambu PLA Matte vira Anycubic PLA Matte, PETG vira PETG etc.)
- as velocidades e as temperaturas

---

## 📥 Como baixar

1. Na lateral direita desta página, clique em **Releases**.
2. Na versão mais recente, baixe o arquivo **`MakerWorld-KobraX.zip`**.
3. Descompacte o arquivo numa pasta que você **não vá apagar**, por exemplo `Documentos\Extensões\kobrax`.

## 🧩 Como instalar (uma vez só)

1. No Chrome, digite na barra de endereço `chrome://extensions` e aperte Enter. No Edge, use `edge://extensions`.
2. Ligue o **Modo do desenvolvedor**, no canto superior direito.
3. Clique em **Carregar sem compactação**.
4. Escolha a pasta **`kobrax`**, a que tem o arquivo `manifest.json` dentro.
5. Clique no ícone de quebra-cabeça 🧩 da barra do navegador e fixe a extensão (o alfinete 📌).

> O Chrome pode mostrar um aviso sobre extensões no modo de desenvolvedor. É normal para extensões instaladas fora da loja; é só fechar o aviso.

## ▶️ Como usar

1. Entre no MakerWorld com a sua conta e abra o modelo.
2. Escolha o perfil de impressão que você quer.
3. Clique em **Baixar pro Anycubic Slicer**, o botão azul ao lado do botão verde do MakerWorld.
4. Em alguns segundos, cai na pasta Downloads um arquivo terminado em **`_KobraX.3mf`**.
5. Abra esse arquivo no Anycubic Slicer Next escolhendo **abrir como projeto**.

Se o MakerWorld mostrar alguma janela (login, escolha de perfil ou verificação), conclua por lá: a extensão espera.

### ⚡ Abrir direto no Anycubic Slicer Next (opcional, faça uma vez)

1. **No Windows:** clique com o botão direito em qualquer arquivo `.3mf` → **Abrir com** → **Escolher outro aplicativo** → **Anycubic Slicer Next** → marque **Sempre**.
2. **No Chrome:** depois do primeiro download, clique na seta de downloads → nos **⋮** ao lado do arquivo → **Sempre abrir arquivos deste tipo**.

Pronto: o botão passa a baixar, converter e abrir o projeto direto no fatiador.

### Converter um arquivo que você já baixou

Clique no ícone da extensão. Abre uma página onde você solta o `.3mf` e baixa a versão para a Kobra X.

## 🔄 Como atualizar

1. Baixe o `.zip` novo em **Releases**.
2. Substitua os arquivos da sua pasta `kobrax` pelos novos.
3. Em `chrome://extensions`, clique no botão de recarregar (↻) da extensão.

## ❓ Dúvidas comuns

- **O botão não aparece:** recarregue a página do MakerWorld (F5) e confira se a extensão está ligada em `chrome://extensions`.
- **Apareceu "Não chegou nenhum 3MF":** confira se você está logado no MakerWorld e tente de novo.
- **Funciona com outra impressora?** Esta versão é feita para a Kobra X com bico 0,4 mm.

## 🔒 Privacidade

Tudo acontece no seu computador. A extensão só funciona em `makerworld.com`, usa o seu próprio login do site e não envia nada para nenhum servidor.

---

Projeto independente, sem ligação com a Anycubic, a Bambu Lab ou o MakerWorld.
