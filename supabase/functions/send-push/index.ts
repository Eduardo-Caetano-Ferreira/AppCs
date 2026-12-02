// ============================================
// Edge Function: send-push
// Chamada por Database Webhook (INSERT em mood_status / reactions).
// Envia Web Push ao parceiro e registra em push_notifications.
//
// Secrets necessários (supabase secrets set ...):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:voce@exemplo.com), WEBHOOK_SECRET
// (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem no ambiente das Edge Functions)
// Deploy: supabase functions deploy send-push --no-verify-jwt
// ============================================

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:contato@moodlink.app',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

const REACTION_EMOJI: Record<string, string> = {
  heart: '❤️',
  hug: '🫂',
  kiss: '😘',
  wave: '👋',
  thinking: '🤔',
};

interface Webhook {
  type: 'INSERT';
  table: 'mood_status' | 'reactions';
  record: Record<string, any>;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { table, record } = (await req.json()) as Webhook;

  // 1. Descobre remetente, destinatário e texto
  let fromId: string;
  let toId: string | null;
  let body: string;
  let tag: string;

  if (table === 'mood_status') {
    fromId = record.user_id;
    const { data } = await supabase.rpc('get_partner_id', { p_user_id: fromId });
    toId = data as string | null;
    body =
      record.mood_type === 'drawing'
        ? '🎨 Te enviou um desenho!'
        : record.message
          ? `${record.emoji} ${record.message}`
          : `${record.emoji} Atualizou o humor`;
    tag = 'mood';
  } else if (table === 'reactions') {
    fromId = record.from_user_id;
    toId = record.to_user_id;
    body = `${REACTION_EMOJI[record.reaction_type] ?? '💕'} Te mandou um toque`;
    tag = 'reaction';
  } else {
    return new Response('ignored', { status: 200 });
  }
  if (!toId) return new Response('no partner', { status: 200 });

  // 2. Perfis
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_emoji, push_token, push_enabled')
    .in('id', [fromId, toId]);
  const sender = profiles?.find((p) => p.id === fromId);
  const target = profiles?.find((p) => p.id === toId);
  if (!target?.push_enabled || !target.push_token) return new Response('push disabled', { status: 200 });

  // push_token guarda o JSON da PushSubscription (Web Push). Tokens nativos (FCM/APNs) exigem outro canal.
  let subscription: webpush.PushSubscription;
  try {
    subscription = JSON.parse(target.push_token);
    if (!subscription.endpoint) throw new Error('not web push');
  } catch {
    return new Response('unsupported token', { status: 200 });
  }

  const title = `${sender?.display_name ?? 'Seu amor'} ${sender?.avatar_emoji ?? '💕'}`;
  const payload = { title, body, tag, url: table === 'reactions' ? '/' : '/' };

  // 3. Envia
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload), { TTL: 60 * 60, urgency: 'high' });
    await supabase.from('push_notifications').insert({
      couple_id: record.couple_id,
      to_user_id: toId,
      title,
      body,
      data: { table, id: record.id },
    });
    return new Response('sent', { status: 200 });
  } catch (err: any) {
    // 404/410 = assinatura expirada: limpa para não tentar de novo
    if (err?.statusCode === 404 || err?.statusCode === 410) {
      await supabase.from('profiles').update({ push_token: null, push_enabled: false }).eq('id', toId);
    }
    console.error('push failed', err?.statusCode, err?.body);
    return new Response('push failed', { status: 200 });
  }
});
