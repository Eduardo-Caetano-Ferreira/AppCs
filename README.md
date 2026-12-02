# 💕 MoodLink - Humor Compartilhado para Casais

> Um PWA moderno e acolhedor para casais compartilharem humores, mensagens e desenhos em tempo real, com widgets nativos na Tela Inicial e Tela de Bloqueio.

![MoodLink Preview](https://via.placeholder.com/800x400/6366f1/ffffff?text=MoodLink+Preview)

---

## ✨ Funcionalidades

### 🎯 MVP Core
- **🔐 Autenticação Simples** - Magic Link (email) ou Google OAuth via Supabase
- **💑 Pareamento de Casal** - Código de convite de 6 dígitos ou link direto
- **😊 Seletor de Humor** - Grade interativa com 24+ emojis categorizados + emoji personalizado
- **💬 Notas Curtas** - Mensagens de até 100 caracteres
- **🎨 Canvas de Desenho** - Estilo NoteIt: pincel, borracha, cores, desfazer/refazer
- **⚡ Tempo Real** - Atualizações instantâneas via Supabase Realtime
- **🔔 Notificações Push** - Web Push API + Capacitor para nativo
- **📱 PWA Completo** - Instalável, offline-first, Service Worker

### 🏠 Widgets Nativos (via Capacitor)
- **iOS WidgetKit** - Small, Medium, Large + Lock Screen
- **Android Glance** - Redimensionáveis, Lock Screen (Android 12+)
- **Dados Compartilhados** - App Groups (iOS) / SharedPreferences (Android)
- **Atualização Automática** - Timeline + WorkManager

---

## 🛠 Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | Tailwind CSS (Mobile-first, Dark Mode) |
| **Animações** | Framer Motion |
| **State** | Zustand (persistido) |
| **Backend** | Supabase (Postgres + Auth + Realtime + Storage) |
| **PWA** | Vite PWA Plugin (Workbox) |
| **Native** | Capacitor 6 (iOS/Android) |
| **Widgets** | WidgetKit (iOS) / Glance (Android) |
| **Deploy** | Vercel / Netlify + App Stores |

---

## 🚀 Quick Start

### Pré-requisitos
- Node.js 18+
- npm/pnpm/yarn
- Conta no [Supabase](https://supabase.com)
- (Opcional) Xcode para iOS / Android Studio para Android

### 1. Clone e Instale
```bash
git clone https://github.com/seu-usuario/moodlink.git
cd moodlink
npm install
```

### 2. Configure Supabase
1. Crie um projeto no [Supabase Dashboard](https://app.supabase.com)
2. Execute o schema SQL em `supabase/schema.sql` no SQL Editor (tabelas, RLS, RPCs `create_invite`/`accept_invite`, realtime e bucket)
3. Configure Authentication → Providers → Email + Google e adicione `http://localhost:3000/auth/callback` (e a URL de produção) em Redirect URLs
4. Copie `Project URL` e `anon public key`
5. Push: gere as chaves (`npx web-push generate-vapid-keys`), publique a função e crie o webhook:
   ```bash
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:voce@exemplo.com WEBHOOK_SECRET=algo-longo
   supabase functions deploy send-push --no-verify-jwt
   ```
   Depois, em Database → Webhooks, crie um para `mood_status` e outro para `reactions` (INSERT) apontando para a função, com o header `x-webhook-secret`.

### 3. Variáveis de Ambiente
```bash
cp .env.example .env
# Edite .env com suas credenciais
```

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key
VITE_VAPID_PUBLIC_KEY=Bxxxx...  # Gere com: npx web-push generate-vapid-keys
```

### 4. Desenvolvimento
```bash
npm run dev
# Abre em http://localhost:3000
```

### 4.1 Ícones PWA
```bash
npm run icons   # gera public/icons/* a partir de public/favicon.svg
```

### 5. Build de Produção
```bash
npm run build
npm run preview  # Testar build local
```

---

## 📱 PWA - Instalação

### Navegador Desktop/Mobile
1. Acesse o app
2. Menu do navegador → "Instalar MoodLink" / "Adicionar à Tela de Início"
3. App abre em modo standalone

### Verificar PWA
- ✅ `manifest.json` válido
- ✅ Service Worker registrado
- ✅ Ícones 192x192 + 512x512 + maskable
- ✅ HTTPS (necessário para PWA)
- ✅ Offline funcional

---

## 🔧 Capacitor - App Nativo

### Setup Inicial
```bash
# Build da web
npm run build

# Inicializar Capacitor
npx cap init moodlink com.moodlink.app --web-dir=dist

# Adicionar plataformas
npx cap add ios
npx cap add android

# Sincronizar
npx cap sync
```

### iOS (Xcode)
```bash
npx cap open ios
```
1. Selecione Team em Signing & Capabilities
2. Adicione **App Groups** → `group.com.moodlink.widget`
3. Crie **Widget Extension** target
4. Configure WidgetKit (ver guia abaixo)

### Android (Android Studio)
```bash
npx cap open android
```
1. Configure `applicationId` em `build.gradle`
2. Adicione dependências Glance
3. Crie widget receivers no Manifest

---

## 📦 Widgets Nativos - Guia Rápido

### iOS - WidgetKit
```swift
// 1. App Group: group.com.moodlink.widget
// 2. Widget Extension target
// 3. SharedDataManager com UserDefaults(suiteName:)
// 4. TimelineProvider com reload a cada 15min
// 5. Views para .systemSmall, .systemMedium, .systemLarge
```

### Android - Glance
```kotlin
// 1. DataStore para preferências compartilhadas
// 2. GlanceAppWidget subclasses para tamanhos
// 3. AppWidgetProviderInfo XML configs
// 4. WorkManager para updates periódicos
```

### Sincronização PWA ↔ Nativo
```typescript
// No React App (após receber update realtime):
import { WidgetSync } from 'capacitor-widget-sync';

WidgetSync.saveWidgetData({ value: JSON.stringify(widgetData) });
WidgetSync.reloadWidgetTimeline();
```

📖 **Guia Completo**: [CAPACITOR_WIDGETS_GUIDE.md](./CAPACITOR_WIDGETS_GUIDE.md)

---

## 🗄 Schema do Banco (Supabase)

```sql
-- Tabelas principais
profiles        -- Usuários (extends auth.users)
couples         -- Vínculos 1:1 com invite_code
mood_status     -- Histórico de humores (emoji, texto, desenho)
reactions       -- Toques rápidos (❤️ 🫂 😘 👋 🤔)
push_notifications -- Log de notificações enviadas

-- RLS habilitado em todas
-- Realtime em mood_status, reactions, couples
-- Storage bucket: mood-drawings
```

Ver `supabase/schema.sql` para schema completo com índices, triggers e policies.

---

## 📁 Estrutura do Projeto

```
moodlink/
├── public/                 # Assets estáticos + manifest.json
├── src/
│   ├── components/
│   │   ├── ui/            # Button, Input, Card, Modal, Toast...
│   │   ├── mood/          # MoodSelector, MoodCard, WidgetPreview
│   │   ├── canvas/        # DrawingCanvas, Toolbar, useDrawing
│   │   ├── pairing/       # PairingScreen, InviteCodeInput
│   │   └── layout/        # BottomNav, PageTransition
│   ├── pages/
│   │   ├── AuthPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── MyStatusPage.tsx
│   │   └── SettingsPage.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useRealtime.ts
│   │   ├── usePWA.ts
│   │   └── usePushNotifications.ts
│   ├── lib/
│   │   ├── supabase.ts    # Cliente + helpers
│   │   ├── utils.ts       # Formatters, validators, helpers
│   │   ├── constants.ts   # Config, cores, emojis
│   │   └── types.ts       # Types TypeScript
│   ├── stores/
│   │   └── useAppStore.ts # Zustand global store
│   ├── styles/
│   │   └── globals.css    # Tailwind + custom
│   ├── App.tsx            # Root + Routes + Providers
│   └── main.tsx           # Entry point
├── supabase/
│   ├── schema.sql         # Schema completo (tabelas, RLS, RPCs, realtime)
│   └── functions/send-push/  # Edge Function de Web Push
├── src/sw.ts              # Service Worker (app shell + push)
├── src/plugins/widgetSync.ts  # Ponte Capacitor -> widgets nativos
├── capacitor.config.ts
├── scripts/generate-icons.mjs
├── .env.example
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── CAPACITOR_WIDGETS_GUIDE.md
```

---

## 🎨 Design System

### Cores Principais
```css
Primary:   #6366f1 (Indigo) → #a855f7 (Purple)
Accent:    #d946ef (Fuchsia) → #ec4899 (Pink)
Warm:      #f97316 (Orange) → #ef4444 (Red)
Surface:   White / Slate-900 (Dark)
```

### Tipografia
- **Display**: Plus Jakarta Sans (500-800)
- **Body**: Inter (400-700)

### Princípios
- Mobile-first estrito (375px base)
- Touch targets mínimos 44px
- Safe area para notches/Dynamic Island
- Dark mode nativo (CSS `prefers-color-scheme`)
- Animações suaves (spring, 200-300ms)
- Glassmorphism para cards

---

## 🔐 Segurança & Privacidade

- **RLS (Row Level Security)** em todas as tabelas
- **Dados sensíveis** nunca no localStorage (apenas cache)
- **Push tokens** criptografados no Supabase
- **Desenhos** no Storage privado (bucket `mood-drawings`)
- **Sem tracking** de terceiros por padrão
- **LGPD/GDPR ready** - direito ao esquecimento implementado

---

## 📋 Roadmap

### v1.1 - Melhorias
- [ ] Histórico de humores com calendário
- [ ] Temas de cor personalizados
- [ ] Backup/Export de dados (JSON/PDF)
- [ ] Modo "Não perturbe" programado

### v1.2 - Social
- [ ] Galeria de desenhos salvos
- [ ] Datas especiais (aniversários, etc)
- [ ] Compartilhamento seletivo com amigos/família

### v2.0 - Expansão
- [ ] App Apple Watch / Wear OS
- [ ] Widget interativo (responder direto)
- [ ] IA para sugestões de humor
- [ ] Modo "Casamento/Noivado" especial

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch: `git checkout -b feature/nova-funcionalidade`
3. Commit: `git commit -m 'feat: adiciona nova funcionalidade'`
4. Push: `git push origin feature/nova-funcionalidade`
5. Abra Pull Request

### Padrões de Commit
```
feat: nova funcionalidade
fix: correção de bug
docs: documentação
style: formatação
refactor: refatoração
test: testes
chore: manutenção
```

---

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

---

## 💌 Contato & Suporte

- **Email**: contato@moodlink.app
- **Issues**: [GitHub Issues](https://github.com/seu-usuario/moodlink/issues)
- **Discord**: [Comunidade MoodLink](https://discord.gg/moodlink)

---

<div align="center">
  <strong>Feito com 💕 para casais que querem se sentir mais perto</strong>
  <br>
  <sub>MoodLink v1.0.0 • 2024</sub>
</div>