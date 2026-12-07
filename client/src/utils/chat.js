// Text shown under a conversation's name in lists and previews.
export function lastMessageLine(conversation, myId) {
  const last = conversation?.last_message;
  if (!last) return { text: 'No messages yet', muted: true };
  const mine = last.sender_id === myId;
  if (last.is_deleted) return { text: mine ? 'You unsent a message' : 'Message unsent', muted: true, italic: true };
  return { text: `${mine ? 'You: ' : ''}${last.text ?? ''}`, muted: false };
}

export const sortConversations = (list) => [...list].sort(
  (a, b) => new Date(b.last_message?.created_at || b.updated_at) - new Date(a.last_message?.created_at || a.updated_at),
);
