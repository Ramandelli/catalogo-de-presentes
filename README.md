# Catálogo de Presentes

Site de catálogo de presentes de aniversário com reserva de itens, modal de pagamento
e painel administrativo.

## Funcionalidades

- **Catálogo de presentes** com fotos, descrição e status de disponibilidade
- **Reserva de itens** por visitante, com expiração automática: um job de limpeza
  desfaza reservas travadas e devolve o item ao catálogo sem intervenção manual
- **Sessão de visitante anônima** — quem entra não precisa criar conta, e o
  identificador é estável por navegador
- **Estado concorrente tratado no servidor**: duas pessoas reservando o mesmo item
  não sobrescrevem uma à outra
- **Painel administrativo** com login, dashboard de pedidos e configurações
- Exportação e cache de dados com TanStack Query

## Tecnologias

| Camada | Ferramentas |
| --- | --- |
| Front-end | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Estado | TanStack Query, React Context |
| Backend | Firebase (Authentication + Firestore) |
| Testes | Vitest |

## Como rodar

```sh
npm install
npm run dev      # servidor de desenvolvimento
npm run build    # build de produção (gera dist/)
npm test         # testes
```

## Estrutura

```
src/
├── components/       UI compartilhada (GiftCard, modais)
├── pages/            catálogo, login, dashboard do admin
├── hooks/            usePurchases, sessão do visitante
├── services/         Firebase, limpeza de reservas
└── lib/              utilitários
```

## Estrutura de dados (Firestore)

- `gifts` — itens do catálogo
- `purchases` — reservas/compras, com campo de expiração usado pelo job de limpeza


## Credenciais

O repositório não inclui credenciais:

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com) (Authentication + Firestore)
2. Em *Project settings → Your apps*, cole a configuração do seu app substituindo os placeholders em `src/lib/firebase.ts`:
   - `apiKey: "SUA_FIREBASE_API_KEY"` e os demais campos do `firebaseConfig`
