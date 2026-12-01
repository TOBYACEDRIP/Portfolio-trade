/**
 * "Compose email" links. A bare mailto: link only works when the visitor has a
 * default email app set up, so we also offer web Gmail and Outlook compose links.
 */
export type ComposeInput = { to: string; subject?: string; body?: string };

const q = encodeURIComponent;

export function mailtoUrl({ to, subject, body }: ComposeInput) {
  const params = [subject && `subject=${q(subject)}`, body && `body=${q(body)}`].filter(Boolean).join("&");
  return `mailto:${to}${params ? `?${params}` : ""}`;
}

export function gmailUrl({ to, subject, body }: ComposeInput) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}${subject ? `&su=${q(subject)}` : ""}${body ? `&body=${q(body)}` : ""}`;
}

export function outlookUrl({ to, subject, body }: ComposeInput) {
  return `https://outlook.live.com/mail/0/deeplink/compose?to=${q(to)}${subject ? `&subject=${q(subject)}` : ""}${body ? `&body=${q(body)}` : ""}`;
}
