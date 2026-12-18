import fs from 'fs';
import path from 'path';

export interface TelegramOrderPayload {
  orderReference: string;
  customerName: string;
  phoneNumber: string;
  location: string;
  paymentMethod: string;
  itemsSummary: string;
  total: number;
  receiptBuffer?: Buffer;
  receiptFilename?: string;
  receiptMime?: string;
}

function readEnvFile(): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return result;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
      if (m) {
        result[m[1].trim()] = m[2].trim().replace(/^['"]|['"]$/g, '');
      }
    }
  } catch {
    // ignore read errors
  }
  return result;
}

function getEnv(key: string, fileEnv: Record<string, string>): string {
  return (fileEnv[key] || process.env[key] || '').trim();
}

export async function sendOrderToTelegram(
  payload: TelegramOrderPayload
): Promise<{ sent: boolean; error?: string }> {
  const fileEnv = readEnvFile();

  const caption = [
    `<b>🛍 New Order ${payload.orderReference}</b>`,
    `👤 Customer: ${payload.customerName}`,
    `📞 Phone: ${payload.phoneNumber}`,
    `📍 Location: ${payload.location}`,
    `💳 Payment: ${payload.paymentMethod}`,
    '',
    payload.itemsSummary,
    '',
    `<b>💰 Total: $${payload.total.toFixed(2)}</b>`,
  ].join('\n');

  const token =
    getEnv('Telegram_bot_token', fileEnv) ||
    getEnv('TELEGRAM_BOT_TOKEN', fileEnv);
  const chatId =
    getEnv('Telegram_chat_id', fileEnv) ||
    getEnv('chat_id', fileEnv) ||
    getEnv('TELEGRAM_CHAT_ID', fileEnv);

  // 1. Primary: Direct Telegram Bot API using the configured bot token
  if (token && chatId) {
    try {
      if (payload.receiptBuffer && payload.receiptFilename) {
        const isImage = (payload.receiptMime || '').startsWith('image/');
        const method = isImage ? 'sendPhoto' : 'sendDocument';
        const field = isImage ? 'photo' : 'document';

        const form = new FormData();
        form.append('chat_id', chatId);
        form.append('caption', caption);
        form.append('parse_mode', 'HTML');
        form.append(
          field,
          new Blob([new Uint8Array(payload.receiptBuffer)], {
            type: payload.receiptMime || 'application/octet-stream',
          }),
          payload.receiptFilename
        );

        const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
          method: 'POST',
          body: form,
          signal: AbortSignal.timeout(20000),
        });
        if (res.ok) return { sent: true };
        const text = await res.text();
        return { sent: false, error: text };
      }

      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: caption,
          parse_mode: 'HTML',
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) return { sent: true };
      const text = await res.text();
      return { sent: false, error: text };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : 'Telegram Bot API failed',
      };
    }
  }

  // 2. Fallback: Telegram Relay if Bot Token is not set locally
  const rawRelayUrl = getEnv('TELEGRAM_RELAY_URL', fileEnv);
  const relayUrl = rawRelayUrl
    .replace(/^https?:https?:\/\//i, 'https://')
    .replace(/\/+$/, '');
  const relaySecret = getEnv('TELEGRAM_RELAY_SECRET', fileEnv);

  if (relayUrl && relaySecret) {
    try {
      const form = new FormData();
      form.append('caption', caption);
      if (payload.receiptBuffer && payload.receiptFilename) {
        const blob = new Blob([new Uint8Array(payload.receiptBuffer)], {
          type: payload.receiptMime || 'application/octet-stream',
        });
        form.append('receipt', blob, payload.receiptFilename);
      }
      const res = await fetch(`${relayUrl}/send-order`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${relaySecret}` },
        body: form,
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) return { sent: true };
      return { sent: false, error: await res.text() };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : 'Telegram relay failed',
      };
    }
  }

  return { sent: false, error: 'Telegram bot token or chat_id not configured' };
}
