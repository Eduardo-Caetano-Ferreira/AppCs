# 📱 Guia de Widgets Nativos com Capacitor - MoodLink

Este guia explica como transformar o PWA MoodLink em um app nativo iOS/Android com widgets na Tela Inicial e Tela de Bloqueio.

---

## 🏗️ Arquitetura de Dados Compartilhados

```
┌─────────────────────────────────────────────────────────────┐
│                    MOODLINK APP (PWA)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  React App  │  │  Service    │  │  localStorage /     │  │
│  │  (UI/Logic) │──│  Worker     │──│  IndexedDB          │  │
│  └─────────────┘  └─────────────┘  └──────────┬──────────┘  │
└─────────────────────────────────────────────────│────────────┘
                                                  │
                    ┌─────────────────────────────┴─────────────┐
                    ▼                                           ▼
            ┌───────────────┐                           ┌───────────────┐
            │    iOS        │                           │   Android     │
            │  App Groups   │                           │SharedPreferences│
            │ (WidgetKit)   │                           │  (Glance/App   │
            │               │                           │   Widget)     │
            └───────────────┘                           └───────────────┘
```

### Fluxo de Dados
1. **Usuário envia humor** → Salva no Supabase (Realtime)
2. **Realtime recebe** → Atualiza store local + `localStorage.setItem('moodlink_widget_data', JSON.stringify(data))`
3. **Service Worker** → Lê `localStorage` periodicamente
4. **Capacitor Bridge** → Sincroniza com `App Groups` (iOS) / `SharedPreferences` (Android)
5. **Widget nativo** → Lê dados compartilhados e renderiza

---

## 📦 Configuração do Capacitor

### 1. Inicializar Capacitor
```bash
# No projeto MoodLink
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm install @capacitor/push-notifications @capacitor/preferences

npx cap init moodlink com.moodlink.app --web-dir=dist
npx cap add ios
npx cap add android
```

### 2. capacitor.config.ts
```typescript
// capacitor.config.ts
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moodlink.app',
  appName: 'MoodLink',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Preferences: {
      group: 'group.com.moodlink.widget', // iOS App Group
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#6366f1',
      showSpinner: false,
    },
  },
  ios: {
    contentInset: 'automatic',
    scrollEnabled: true,
    limitsNavBarToVisibleBounds: true,
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
```

### 3. Sincronizar e Build
```bash
npm run build
npx cap sync
npx cap open ios     # Abre Xcode
npx cap open android # Abre Android Studio
```

---

## 🍎 iOS - WidgetKit Implementation

### 1. Configurar App Group no Xcode
1. Selecione o projeto → **Signing & Capabilities**
2. Adicione **App Groups** → `group.com.moodlink.widget`
3. Repita para a **Widget Extension**

### 2. Criar Widget Extension
```bash
# No Xcode: File → New → Target → Widget Extension
# Nome: MoodLinkWidget
# Desmarcar "Include Configuration Intent"
```

### 3. Shared Data Manager (Swift)
```swift
// SharedDataManager.swift
import Foundation
import WidgetKit

struct WidgetData: Codable {
    let partnerName: String
    let partnerEmoji: String
    let partnerAvatarColor: String
    let emoji: String
    let message: String?
    let drawingThumb: String?
    let moodType: String
    let updatedAt: String
    let timeAgo: String
}

class SharedDataManager {
    static let shared = SharedDataManager()
    private let appGroupId = "group.com.moodlink.widget"
    private let userDefaultsKey = "moodlink_widget_data"
    
    private var userDefaults: UserDefaults? {
        return UserDefaults(suiteName: appGroupId)
    }
    
    func saveWidgetData(_ data: WidgetData) {
        let encoder = JSONEncoder()
        if let encoded = try? encoder.encode(data) {
            userDefaults?.set(encoded, forKey: userDefaultsKey)
            // Notificar WidgetKit para atualizar
            WidgetCenter.shared.reloadAllTimelines()
        }
    }
    
    func getWidgetData() -> WidgetData? {
        guard let data = userDefaults?.data(forKey: userDefaultsKey) else { return nil }
        let decoder = JSONDecoder()
        return try? decoder.decode(WidgetData.self, from: data)
    }
}
```

### 4. Widget Entry & Timeline
```swift
// MoodLinkWidget.swift
import WidgetKit
import SwiftUI

struct MoodLinkEntry: TimelineEntry {
    let date: Date
    let widgetData: WidgetData?
}

struct MoodLinkProvider: TimelineProvider {
    func placeholder(in context: Context) -> MoodLinkEntry {
        MoodLinkEntry(date: Date(), widgetData: nil)
    }
    
    func getSnapshot(in context: Context, completion: @escaping (MoodLinkEntry) -> ()) {
        let data = SharedDataManager.shared.getWidgetData()
        completion(MoodLinkEntry(date: Date(), widgetData: data))
    }
    
    func getTimeline(in context: Context, completion: @escaping (Timeline<MoodLinkEntry>) -> ()) {
        let data = SharedDataManager.shared.getWidgetData()
        let entry = MoodLinkEntry(date: Date(), widgetData: data)
        
        // Atualizar a cada 15 min ou quando houver mudança
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}
```

### 5. Widget Views (Small, Medium, Large)
```swift
// WidgetViews.swift
import SwiftUI

struct MoodLinkWidgetView: View {
    let entry: MoodLinkProvider.Entry
    @Environment(\.widgetFamily) var family
    
    var body: some View {
        switch family {
        case .systemSmall:
            SmallWidgetView(data: entry.widgetData)
        case .systemMedium:
            MediumWidgetView(data: entry.widgetData)
        case .systemLarge:
            LargeWidgetView(data: entry.widgetData)
        default:
            SmallWidgetView(data: entry.widgetData)
        }
    }
}

// Small: 158x158 - Apenas emoji + nome
struct SmallWidgetView: View {
    let data: WidgetData?
    
    var body: some View {
        ZStack {
            backgroundGradient
            VStack(spacing: 8) {
                if let data = data {
                    Text(data.partnerEmoji).font(.system(size: 24))
                    Text(data.emoji).font(.system(size: 48))
                    Text(data.partnerName).font(.caption).bold().lineLimit(1)
                    Text(data.timeAgo).font(.caption2).foregroundColor(.secondary)
                } else {
                    Text("💑").font(.system(size: 48))
                    Text("Conecte-se").font(.caption).bold()
                }
            }
        }
    }
}

// Medium: 329x158 - Emoji + mensagem + tempo
struct MediumWidgetView: View {
    let data: WidgetData?
    
    var body: some View {
        ZStack {
            backgroundGradient
            HStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 4) {
                    if let data = data {
                        HStack {
                            Text(data.partnerEmoji).font(.title2)
                            Text(data.partnerName).font(.headline).bold().lineLimit(1)
                        }
                        Text(data.emoji).font(.system(size: 56))
                        if let msg = data.message, !msg.isEmpty {
                            Text("\"\(msg)\"").font(.subheadline).italic().lineLimit(2)
                        }
                        Text(data.timeAgo).font(.caption2).foregroundColor(.secondary)
                    }
                }
                Spacer()
            }
            .padding()
        }
    }
}

// Large: 329x345 - Completo com desenho
struct LargeWidgetView: View {
    let data: WidgetData?
    
    var body: some View {
        ZStack {
            backgroundGradient
            VStack(spacing: 12) {
                if let data = data {
                    HStack {
                        Text(data.partnerEmoji).font(.title)
                        Text(data.partnerName).font(.title2).bold()
                        Spacer()
                        Text(data.timeAgo).font(.caption).foregroundColor(.secondary)
                    }
                    
                    Text(data.emoji).font(.system(size: 80))
                    
                    if let msg = data.message, !msg.isEmpty {
                        Text("\"\(msg)\"").font(.body).italic().multilineTextAlignment(.center)
                    }
                    
                    if let thumb = data.drawingThumb,
                       let imageData = Data(base64Encoded: thumb),
                       let uiImage = UIImage(data: imageData) {
                        Image(uiImage: uiImage)
                            .resizable()
                            .aspectRatio(contentMode: .fit)
                            .frame(maxHeight: 120)
                            .cornerRadius(12)
                    }
                    
                    Spacer()
                }
            }
            .padding()
        }
    }
}

// Gradiente de fundo compartilhado
var backgroundGradient: some View {
    LinearGradient(
        colors: [Color(hex: "6366f1"), Color(hex: "a855f7")],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
}

extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 3: (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6: (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default: (a, r, g, b) = (255, 1, 1, 1)
        }
        self.init(.sRGB, red: Double(r)/255, green: Double(g)/255, blue: Double(b)/255, opacity: Double(a)/255)
    }
}
```

### 6. Registrar Widget
```swift
// MoodLinkWidget.swift (final)
@main
struct MoodLinkWidget: Widget {
    let kind: String = "MoodLinkWidget"
    
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MoodLinkProvider()) { entry in
            MoodLinkWidgetView(entry: entry)
        }
        .configurationDisplayName("MoodLink")
        .description("Veja o humor do seu parceiro na tela inicial")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
```

---

## 🤖 Android - Glance/App Widget Implementation

### 1. Dependencies (build.gradle.kts)
```kotlin
dependencies {
    implementation("androidx.glance:glance:1.1.0")
    implementation("androidx.glance:glance-wear:1.1.0")
    implementation("androidx.glance:glance-appwidget:1.1.0")
    implementation("androidx.datastore:datastore-preferences:1.1.1")
}
```

### 2. DataStore para Dados Compartilhados
```kotlin
// WidgetDataStore.kt
import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.mutablePreferencesOf
import androidx.datastore.preferences.core.preferencesKey
import androidx.datastore.preferences.rx3.RxDataStore
import androidx.datastore.rx3.RxDataStoreBuilder
import com.google.gson.Gson
import io.reactivex.rxjava3.core.Single

data class WidgetData(
    val partnerName: String,
    val partnerEmoji: String,
    val partnerAvatarColor: String,
    val emoji: String,
    val message: String?,
    val drawingThumb: String?,
    val moodType: String,
    val updatedAt: String,
    val timeAgo: String
)

class WidgetDataStore(private val context: Context) {
    private val gson = Gson()
    private val dataKey = preferencesKey<Any>("widget_data_json")
    
    private val dataStore: RxDataStore<Preferences> = RxDataStoreBuilder(
        context, "moodlink_widget_datastore"
    ).build()
    
    suspend fun saveWidgetData(data: WidgetData) {
        val json = gson.toJson(data)
        dataStore.updateData { it.mutablePreferencesOf(dataKey to json) }
    }
    
    fun getWidgetData(): Single<WidgetData?> {
        return dataStore.data
            .map { prefs ->
                val json = prefs[dataKey] as? String
                json?.let { gson.fromJson(it, WidgetData::class.java) }
            }
            .firstOrError()
    }
}
```

### 3. Glance Widget (Kotlin)
```kotlin
// MoodLinkWidget.kt
import androidx.glance.GlanceModifier
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.provideGlance
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.text.Text
import androidx.glance.text.fontWeight
import androidx.glance.unit.dp
import androidx.glance.unit.sp

class MoodLinkWidget : GlanceAppWidget() {
    private val dataStore = WidgetDataStore(context)
    
    @Composable
    override fun Content() {
        val data = dataStore.getWidgetData().blockingGet()
        val theme = GlanceTheme
        
        Box(
            modifier = GlanceModifier
                .fillMaxSize()
                .background(theme.colors.primaryGradient),
            contentAlignment = androidx.glance.Alignment.Center
        ) {
            Column(
                modifier = GlanceModifier.fillMaxWidth().padding(16.dp),
                horizontalAlignment = androidx.glance.Alignment.Start
            ) {
                data?.let { widgetData ->
                    // Header
                    Row(
                        modifier = GlanceModifier.fillMaxWidth(),
                        horizontalArrangement = androidx.glance.Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(text = "${widgetData.partnerEmoji} ${widgetData.partnerName}",
                                fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color.White)
                            Text(text = widgetData.timeAgo, fontSize = 12.sp, color = Color.White.copy(alpha = 0.7f))
                        }
                    }
                    
                    androidx.glance.layout.Spacer(modifier = GlanceModifier.padding(top = 8.dp))
                    
                    // Emoji Grande
                    Text(text = widgetData.emoji, fontSize = 64.sp, color = Color.White)
                    
                    androidx.glance.layout.Spacer(modifier = GlanceModifier.padding(top = 8.dp))
                    
                    // Mensagem
                    widgetData.message?.let { msg ->
                        Text(text = "\"$msg\"", fontSize = 16.sp, fontWeight = FontWeight.Normal, 
                            color = Color.White, maxLines = 2)
                    }
                    
                    // Desenho (se houver)
                    widgetData.drawingThumb?.let { thumb ->
                        // Glance não suporta imagens base64 diretamente
                        // Precisa salvar como arquivo e usar ImageProvider
                    }
                } ?: run {
                    // Estado vazio
                    Column(
                        modifier = GlanceModifier.fillMaxSize(),
                        horizontalAlignment = androidx.glance.Alignment.Center,
                        verticalArrangement = androidx.glance.Arrangement.Center
                    ) {
                        Text(text = "💑", fontSize = 48.sp)
                        Text(text = "Conecte-se com seu parceiro", fontSize = 14.sp, color = Color.White.copy(alpha = 0.8f))
                    }
                }
            }
        }
    }
}

// Receiver para diferentes tamanhos
class MoodLinkWidgetSmall : MoodLinkWidget()
class MoodLinkWidgetMedium : MoodLinkWidget()
class MoodLinkWidgetLarge : MoodLinkWidget()

// Manifest entries (adicionar no AndroidManifest.xml)
/*
<receiver android:name=".MoodLinkWidgetSmall$MoodLinkWidgetReceiver"
    android:exported="true"
    android:label="@string/widget_small_name">
    <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
    </intent-filter>
    <meta-data
        android:name="android.appwidget.provider"
        android:resource="@xml/widget_small_info" />
</receiver>

<receiver android:name=".MoodLinkWidgetMedium$MoodLinkWidgetReceiver" ... />
<receiver android:name=".MoodLinkWidgetLarge$MoodLinkWidgetReceiver" ... />
*/
```

### 4. XML Configuração (res/xml/widget_medium_info.xml)
```xml
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="270dp"
    android:minHeight="110dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:maxResizeWidth="500dp"
    android:maxResizeHeight="300dp"
    android:updatePeriodMillis="900000"
    android:initialLayout="@layout/widget_medium_layout"
    android:previewImage="@drawable/widget_preview_medium"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen|keyguard"
    android:configure="com.moodlink.widget.MoodLinkWidgetConfigActivity">
</appwidget-provider>
```

---

## 🔗 Capacitor Bridge - Sincronização PWA ↔ Nativo

### 1. Plugin Customizado (capacitor-widget-sync)
```typescript
// plugins/widget-sync/src/web.ts
import { WebPlugin } from '@capacitor/core';
import type { WidgetSyncPlugin } from './definitions';

export class WidgetSyncWeb extends WebPlugin implements WidgetSyncPlugin {
  async saveWidgetData(data: { value: string }): Promise<void> {
    localStorage.setItem('moodlink_widget_data', data.value);
  }
  
  async getWidgetData(): Promise<{ value: string }> {
    return { value: localStorage.getItem('moodlink_widget_data') || '{}' };
  }
  
  async reloadWidgetTimeline(): Promise<void> {
    // No web, apenas dispara evento
    window.dispatchEvent(new CustomEvent('widget:reload'));
  }
}
```

```swift
// plugins/widget-sync/ios/WidgetSyncPlugin.swift
import Capacitor
import WidgetKit

@objc(WidgetSyncPlugin)
public class WidgetSyncPlugin: CAPPlugin {
    let dataManager = SharedDataManager.shared
    
    @objc func saveWidgetData(_ call: CAPPluginCall) {
        guard let jsonString = call.getString("value"),
              let data = jsonString.data(using: .utf8),
              let widgetData = try? JSONDecoder().decode(WidgetData.self, from: data) else {
            call.reject("Invalid data")
            return
        }
        
        dataManager.saveWidgetData(widgetData)
        call.resolve()
    }
    
    @objc func getWidgetData(_ call: CAPPluginCall) {
        if let data = dataManager.getWidgetData(),
           let json = try? JSONEncoder().encode(data),
           let jsonString = String(data: json, encoding: .utf8) {
            call.resolve(["value": jsonString])
        } else {
            call.resolve(["value": "{}"])
        }
    }
    
    @objc func reloadWidgetTimeline(_ call: CAPPluginCall) {
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
```

```kotlin
// plugins/widget-sync/android/src/main/java/com/moodlink/widgets/WidgetSyncPlugin.kt
package com.moodlink.widgets

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "WidgetSync")
class WidgetSyncPlugin : Plugin() {
    private val dataStore = WidgetDataStore(context!!)
    
    @PluginMethod
    fun saveWidgetData(call: PluginCall) {
        val jsonString = call.getString("value") ?: return
        val gson = com.google.gson.Gson()
        val data = gson.fromJson(jsonString, WidgetData::class.java)
        
        coroutineScope.launch {
            dataStore.saveWidgetData(data)
            call.resolve()
        }
    }
    
    @PluginMethod
    fun getWidgetData(call: PluginCall) {
        coroutineScope.launch {
            val data = dataStore.getWidgetData().blockingGet()
            val gson = com.google.gson.Gson()
            val json = data?.let { gson.toJson(it) } ?: "{}"
            call.resolve(JSObject().put("value", json))
        }
    }
    
    @PluginMethod
    fun reloadWidgetTimeline(call: PluginCall) {
        // Android: WorkManager para atualizar widget
        androidx.work.WorkManager.getInstance(context!!)
            .enqueueUniqueWork("widget_update", 
                androidx.work.ExistingWorkPolicy.REPLACE,
                androidx.work.OneTimeWorkRequestBuilder<WidgetUpdateWorker>().build())
        call.resolve()
    }
}
```

### 2. Usar no React App
```typescript
// hooks/useWidgetSync.ts
import { useEffect } from 'react';
import { WidgetSync } from 'capacitor-widget-sync';
import { useAppStore } from '@/stores/useAppStore';

export function useWidgetSync() {
  const { partnerLatestMood, partner } = useAppStore();
  
  useEffect(() => {
    if (!partner || !partnerLatestMood) return;
    
    const widgetData = {
      partnerName: partner.display_name,
      partnerEmoji: partner.avatar_emoji,
      partnerAvatarColor: partner.avatar_color,
      emoji: partnerLatestMood.emoji,
      message: partnerLatestMood.message,
      drawingThumb: partnerLatestMood.drawing_thumb,
      moodType: partnerLatestMood.mood_type,
      updatedAt: partnerLatestMood.created_at,
      timeAgo: formatTimeAgo(partnerLatestMood.created_at), // importar do utils
    };
    
    // Salvar via Capacitor (funciona tanto web quanto nativo)
    WidgetSync.saveWidgetData({ value: JSON.stringify(widgetData) });
    WidgetSync.reloadWidgetTimeline();
  }, [partnerLatestMood, partner]);
}
```

---

## 🚀 Checklist de Deploy

### iOS (App Store)
- [ ] Configurar App Groups no Apple Developer Portal
- [ ] Adicionar Widget Extension target
- [ ] Configurar provisioning profiles
- [ ] Testar widgets em device real (Simulator não mostra Lock Screen widgets)
- [ ] App Store Connect: adicionar screenshots de widgets
- [ ] Privacy Policy atualizada

### Android (Play Store)
- [ ] Configurar Glance AppWidget
- [ ] Testar em diferentes launchers (Pixel, Samsung, etc.)
- [ ] Verificar Lock Screen widget (Android 12+)
- [ ] Testar redimensionamento
- [ ] Play Console: feature graphic para widgets

### PWA (Fallback)
- [ ] Service Worker funcionando offline
- [ ] Install prompt aparecendo
- [ ] localStorage sync funcionando
- [ ] Web Push configurado (VAPID keys)

---

## 📱 Teste de Widgets

### iOS
```bash
# No device físico:
1. Build & Run no Xcode
2. Long press Home Screen → "+" → Buscar "MoodLink"
3. Adicionar tamanhos Small/Medium/Large
4. Lock Screen: Customize → Add Widgets → MoodLink
```

### Android
```bash
# No device/emulator:
1. Build & Run no Android Studio
2. Long press Home Screen → Widgets → MoodLink
3. Arrasar tamanhos diferentes
4. Lock Screen: (Android 12+) Settings → Display → Lock Screen → Widgets
```

---

## 🔧 Troubleshooting

| Problema | Solução |
|----------|---------|
| Widget não atualiza | Verificar `WidgetCenter.shared.reloadAllTimelines()` / WorkManager |
| Dados não sincronizam | Verificar App Group ID / DataStore nome |
| Widget em branco | Verificar `getTimeline` retorna entry válido |
| Crash no widget | Verificar logs no Console (iOS) / Logcat (Android) |
| Imagem não carrega | Glance: usar ImageProvider com arquivo local, não base64 |

---

## 📚 Recursos Úteis

- [WidgetKit Documentation](https://developer.apple.com/documentation/widgetkit)
- [Glance for App Widgets](https://developer.android.com/jetpack/compose/glance)
- [Capacitor Custom Plugins](https://capacitorjs.com/docs/plugins)
- [App Groups Setup](https://developer.apple.com/documentation/bundleresources/entitlements/com_apple_security_application-groups)
- [DataStore Preferences](https://developer.android.com/topic/libraries/architecture/datastore)

---

*Última atualização: 2024 - MoodLink v1.0*