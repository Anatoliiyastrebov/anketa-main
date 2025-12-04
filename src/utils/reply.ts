import { TELEGRAM_CONFIG, isTelegramConfigured } from "@/config/telegram";
import { StoredSubmission } from "./storage";

export interface ReplyResult {
  success: boolean;
  error?: string;
}

export const sendReplyToTelegram = async (
  submission: StoredSubmission,
  message: string
): Promise<ReplyResult> => {
  if (!isTelegramConfigured()) {
    return {
      success: false,
      error: "Telegram не настроен",
    };
  }

  // Получаем Telegram ID пользователя
  let telegramUserId: number | null = null;

  if (submission.authUser?.platform === "telegram") {
    telegramUserId = submission.authUser.user.id;
  } else if (submission.telegramUser) {
    telegramUserId = submission.telegramUser.id;
  }

  if (!telegramUserId) {
    return {
      success: false,
      error: "У пользователя нет Telegram ID для отправки сообщения",
    };
  }

  const url = `https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: telegramUserId,
        text: message,
        parse_mode: "Markdown",
      }),
    });

    const result = await response.json();

    if (!result.ok) {
      console.error("Telegram API error:", result);
      return {
        success: false,
        error: result.description || "Ошибка отправки сообщения",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Network error:", error);
    return {
      success: false,
      error: "Ошибка сети. Проверьте подключение.",
    };
  }
};

