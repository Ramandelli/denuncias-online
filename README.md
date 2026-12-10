# Plataforma de Denúncias Online

Plataforma de denúncias urbanas com **mapa, painel administrativo e status em tempo real**: o cidadão abre a denúncia com geolocalização e foto, e a gestão acompanha a evolução sem recarregar a página.

## Funcionalidades

- **Abertura de denúncia com geolocalização** no mapa: captura de coordenadas, endereço e evidência fotográfica
- **Painel administrativo em tempo real** — status (aberto / em andamento / resolvido) atualizados por listeners `onSnapshot` do Firestore
- **Autenticação** com rotas privadas, controle de sessão e registro de consentimento na política de privacidade
- **Regras de segurança no Firestore** para que cada usuário só enxergue o que de fato pode ver

## Stack

| Camada | Tecnologias |
| --- | --- |
| Front-end | React 18, TypeScript, Vite |
| Backend | Firebase (Authentication + Firestore) |
| Mapa | Google Maps |

## Como rodar

```sh
npm install
npm run dev      # servidor de desenvolvimento
npm run build    # build de produção (gera dist/)
npm run lint     # eslint
```

> É preciso ter um projeto Firebase configurado com Authentication, Firestore e Google Maps API key.


## Credenciais

Gere as suas credenciais antes de rodar:

### Firebase (banco e autenticação)

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com) e ative **Authentication** e **Firestore**
2. Em *Project settings → Your apps*, cole a configuração do seu app substituindo os placeholders em `src/firebase.ts`:
   - `apiKey: "SUA_FIREBASE_API_KEY"` e os demais campos do `firebaseConfig`

### Google Maps

1. Ative a **Maps JavaScript API** e gere uma chave em [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. Substitua `SUA_GOOGLE_MAPS_API_KEY` em:
   - `src/pages/ReportIssue.tsx`
   - `src/components/EditIssueForm.tsx`

> Restrinja a chave ao domínio/referrer onde o app será publicado.
