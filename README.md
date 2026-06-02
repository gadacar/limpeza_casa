# 🧹 Limpeza da Casa

App simples para gerir a limpeza da casa entre **Gustavo, Gabriel e João**:

- **Escala automática** — a cada semana o rodízio gira sozinho (Sala / Cozinha / Banheiro). Cada pessoa fica com um cômodo diferente do que pegou na semana anterior, e nunca há repetição na mesma semana.
- **Marcar como limpo** — qualquer um marca o cômodo quando termina.
- **Advertências de louça suja** — registre quem deixou a louça, com descrição e **foto**.
- **Tempo real** — os três celulares se atualizam juntos automaticamente.

Tudo **100% gratuito**: app no **GitHub Pages** + banco e fotos no **Supabase**.

---

## Passo a passo de instalação (≈ 10 min)

### 1. Criar o projeto no Supabase (banco grátis)

1. Acesse [supabase.com](https://supabase.com) e clique em **Start your project** (pode logar com a conta do GitHub).
2. Crie um **New project**. Escolha um nome (ex: `limpeza-casa`), uma senha qualquer e a região mais próxima (South America). Aguarde ~2 min provisionar.
3. No menu lateral, vá em **SQL Editor → New query**, cole **todo** o conteúdo do arquivo [`supabase-schema.sql`](./supabase-schema.sql) e clique em **Run**. Isso cria as tabelas, as regras de segurança e o bucket de fotos.

### 2. Pegar as chaves do Supabase

1. No Supabase, vá em **Project Settings (engrenagem) → Data API**.
2. Copie a **URL** do projeto (ex: `https://abcd1234.supabase.co`).
3. Em **Project Settings → API Keys**, copie a chave **`anon` `public`**.

### 3. Configurar o app

Abra o arquivo [`config.js`](./config.js) e substitua os dois valores:

```js
const SUPABASE_URL = "https://SEU-PROJETO.supabase.co";  // ← sua URL
const SUPABASE_ANON_KEY = "COLE_AQUI_SUA_CHAVE_ANON_PUBLIC"; // ← sua chave anon
```

> A chave `anon` é **pública por natureza** — pode ficar no repositório sem problema. O banco é protegido pelas regras (RLS) criadas no schema, e os dados não são sensíveis.

### 4. Publicar no GitHub Pages (grátis)

1. Crie um repositório no GitHub (ex: `limpeza-casa`) e envie estes arquivos:

   ```bash
   git init
   git add .
   git commit -m "App de limpeza da casa"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/limpeza-casa.git
   git push -u origin main
   ```

2. No repositório, vá em **Settings → Pages**.
3. Em **Source**, escolha **Deploy from a branch**, selecione a branch **`main`** e a pasta **`/ (root)`**. Salve.
4. Aguarde ~1 min. O GitHub mostrará o link público, algo como:

   ```
   https://SEU-USUARIO.github.io/limpeza-casa/
   ```

5. Mande esse link no grupo da casa. Cada um pode abrir no celular e **adicionar à tela inicial** para usar como app.

---

## Como funciona o rodízio

A escala é calculada automaticamente pela semana do ano (não precisa configurar nada). A cada nova semana, todo mundo troca de cômodo:

| Semana | Gustavo | Gabriel | João |
|--------|---------|---------|------|
| 1      | Sala     | Cozinha  | Banheiro |
| 2      | Cozinha  | Banheiro | Sala     |
| 3      | Banheiro | Sala     | Cozinha  |
| 4      | Sala     | Cozinha  | Banheiro |
| …      | …        | …        | …        |

Para mudar os nomes ou os cômodos, edite as listas `PESSOAS` e `COMODOS` no final do `config.js`.

---

## Arquivos do projeto

| Arquivo | O que é |
|---------|---------|
| `index.html` | Interface do app |
| `style.css` | Estilos (visual mobile) |
| `app.js` | Lógica (rodízio, conclusões, advertências, fotos) |
| `config.js` | **Suas chaves do Supabase** e nomes/cômodos |
| `supabase-schema.sql` | Script do banco (rodar 1x no Supabase) |
