import { getRequestConfig } from "next-intl/server";
import { getLocale } from "./get-locale";
import { localeFallbacks, type Locale } from "./locale";

type MessageTree = { [key: string]: string | MessageTree };

const loadMessages: Record<Locale, () => Promise<{ default: MessageTree }>> = {
  fa: () => import("../messages/fa.json"),
  en: () => import("../messages/en.json"),
  de: () => import("../messages/de.json"),
};

/** Deep-merge lower-priority dictionaries first; the requested locale wins. */
function mergeMessages(target: MessageTree, source: MessageTree): MessageTree {
  for (const [key, value] of Object.entries(source)) {
    const current = target[key];
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      current !== null &&
      typeof current === "object" &&
      !Array.isArray(current)
    ) {
      target[key] = mergeMessages(
        { ...(current as MessageTree) },
        value as MessageTree,
      );
    } else if (typeof value !== "string" || value.trim() !== "" || target[key] === undefined) {
      // Treat an empty translation as missing so the next fallback dictionary
      // remains visible instead of rendering a blank label.
      target[key] = value;
    }
  }
  return target;
}

async function getMessagesWithFallback(locale: Locale): Promise<MessageTree> {
  const fallbacks = [...localeFallbacks(locale)].reverse();
  let merged: MessageTree = {};

  for (const candidate of fallbacks) {
    const { default: messages } = await loadMessages[candidate]();
    merged = mergeMessages(merged, messages);
  }

  return merged;
}

export default getRequestConfig(async () => {
  const locale = await getLocale();
  return {
    locale,
    messages: await getMessagesWithFallback(locale),
  };
});
