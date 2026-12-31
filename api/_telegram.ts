import type { GuestWish } from '../src/types/wedding.js'

export async function notifyGuestWish(
  wish: GuestWish,
  env: Record<string, string | undefined> = process.env
): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = env.TELEGRAM_CHAT_ID?.trim()
  if (!token || !chatId) {
    console.warn('Telegram wedding wish alert skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set.')
    return
  }

  // The wish is already stored. A failed alert must not cause a second submission.
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `💌 សារជូនពរពីភ្ញៀវកិត្តិយស\n\nពី ៖ ${wish.author}\n\n${wish.message}`,
        link_preview_options: { is_disabled: true },
      }),
    })
    const result = await response.json() as { ok?: boolean }
    if (!response.ok || !result.ok) {
      console.warn('Telegram rejected the wedding wish alert. HTTP status', response.status)
    }
  } catch {
    // Fetch errors may include the bot token in the URL.
    console.warn('Telegram wedding wish alert could not be delivered.')
  }
}
