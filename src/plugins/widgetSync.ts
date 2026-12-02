// ============================================
// PONTE COM WIDGETS NATIVOS (Capacitor) - MOODLINK
// ============================================
// No app empacotado, chama o plugin nativo "WidgetSync" (ver CAPACITOR_WIDGETS_GUIDE.md):
//   iOS     -> App Group (UserDefaults suite) + WidgetCenter.reloadAllTimelines()
//   Android -> SharedPreferences/DataStore + AppWidgetManager.updateAppWidget()
// Na web (PWA) cai no fallback: apenas localStorage + evento.

import { Capacitor, registerPlugin, WebPlugin } from '@capacitor/core';

export const WIDGET_STORAGE_KEY = 'moodlink_widget_data';

export interface WidgetSyncPlugin {
  saveWidgetData(options: { value: string }): Promise<void>;
  getWidgetData(): Promise<{ value: string }>;
  reloadWidgetTimeline(): Promise<void>;
}

class WidgetSyncWeb extends WebPlugin implements WidgetSyncPlugin {
  async saveWidgetData({ value }: { value: string }): Promise<void> {
    try {
      localStorage.setItem(WIDGET_STORAGE_KEY, value);
    } catch {
      /* storage indisponível */
    }
  }
  async getWidgetData(): Promise<{ value: string }> {
    try {
      return { value: localStorage.getItem(WIDGET_STORAGE_KEY) ?? '{}' };
    } catch {
      return { value: '{}' };
    }
  }
  async reloadWidgetTimeline(): Promise<void> {
    window.dispatchEvent(new CustomEvent('moodlink:widget-reload'));
  }
}

export const WidgetSync = registerPlugin<WidgetSyncPlugin>('WidgetSync', {
  web: () => new WidgetSyncWeb(),
});

export const isNative = () => Capacitor.isNativePlatform();
