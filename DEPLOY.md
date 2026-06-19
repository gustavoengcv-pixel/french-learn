# Deploy Gratuito na Vercel

## Passo a Passo (5 minutos)

### 1. Criar conta GitHub (se não tiver)
Acesse: https://github.com

### 2. Criar repositório e enviar o código

No PowerShell, dentro da pasta do projeto:

```powershell
git init
git add .
git commit -m "FrenchLearn MVP"
```

Crie um repo no GitHub (botão "New repository"), depois:

```powershell
git remote add origin https://github.com/SEU_USUARIO/french-learn.git
git branch -M main
git push -u origin main
```

### 3. Deploy na Vercel

1. Acesse: https://vercel.com
2. Clique em "Sign Up" → "Continue with GitHub"
3. Clique em "Add New Project"
4. Selecione o repositório `french-learn`
5. Em **Environment Variables**, adicione:
   - `OPENAI_API_KEY` = sua chave da OpenAI
6. Clique em **Deploy**

Pronto! Em ~2 minutos você terá um link como:
`https://french-learn.vercel.app`

### Domínio personalizado (opcional, gratuito)
Na Vercel, vá em Settings > Domains e adicione seu domínio.

---

## Atualizar depois

Sempre que fizer mudanças:
```powershell
git add .
git commit -m "descrição da mudança"
git push
```
A Vercel faz redeploy automático.
