import type { CryptoIconKey } from "@/lib/crypto-methods";

export function CryptoIcon({
  coin,
  className = "h-6 w-6 shrink-0",
}: {
  coin: CryptoIconKey;
  className?: string;
}) {
  switch (coin) {
    case "btc":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <path
            fill="#FFF"
            d="M22.2 14.1c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.6-.4-.7 2.6c-.4-.1-.9-.2-1.3-.3l.7-2.6-1.6-.4-.7 2.7c-.3-.1-.7-.2-1-.2v-.1l-2.3-.6-.4 1.7s1.2.3 1.2.3c.7.2.8.6.8 1l-.8 3.1c0 .1.1.1.1.1h-.1l-1.1 4.4c-.1.2-.3.5-.8.4 0 0-1.2-.3-1.2-.3l-.8 1.9 2.1.5c.4.1.8.2 1.2.3l-.7 2.7 1.6.4.7-2.7c.4.1.9.2 1.3.3l-.7 2.7 1.6.4.7-2.7c2.8.5 4.9.3 5.8-2.2.7-2 0-3.2-1.5-4 1.1-.3 1.9-1 2.1-2.5zm-3.8 5.3c-.5 2-3.9.9-5 .6l.9-3.6c1.1.3 4.6.8 4.1 3zm.5-5.3c-.5 1.8-3.3.9-4.2.7l.8-3.2c.9.2 3.9.7 3.4 2.5z"
          />
        </svg>
      );
    case "eth":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <path fill="#FFF" fillOpacity="0.65" d="M16 5v8.1l6.8 3.1L16 5z" />
          <path fill="#FFF" d="M16 5L9.2 16.2l6.8-3.1V5z" />
          <path fill="#FFF" fillOpacity="0.65" d="M16 21.5V27l6.8-9.5-6.8 4z" />
          <path fill="#FFF" d="M16 27v-5.5l-6.8-4L16 27z" />
          <path fill="#FFF" fillOpacity="0.25" d="M16 20.2l6.8-4-6.8-3.1v7.1z" />
          <path fill="#FFF" fillOpacity="0.65" d="M9.2 16.2l6.8 4v-7.1l-6.8 3.1z" />
        </svg>
      );
    case "usdt":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#26A17B" />
          <path
            fill="#FFF"
            d="M17.9 17.4v-.1c-.1 0-.7.1-1.9.1-1 0-1.7 0-1.9-.1v.1c-3.8-.2-6.6-.8-6.6-1.6 0-.8 2.8-1.5 6.6-1.6v2.6c.2 0 .9.1 1.9.1 1.2 0 1.8-.1 1.9-.1v-2.6c3.8.2 6.6.8 6.6 1.6 0 .8-2.8 1.5-6.6 1.6zm0-3.5v-2.3h5.3V8.2H8.8v3.4h5.3v2.3c-4.3.2-7.5 1.1-7.5 2.1s3.2 1.9 7.5 2.1V25h3.8v-6.9c4.3-.2 7.5-1.1 7.5-2.1s-3.2-1.9-7.5-2.1z"
          />
        </svg>
      );
    case "usdc":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#2775CA" />
          <path
            fill="#FFF"
            d="M16 6.5a9.5 9.5 0 100 19 9.5 9.5 0 000-19zm0 17.2a7.7 7.7 0 110-15.4 7.7 7.7 0 010 15.4zm.8-10.9v-1.5h-1.6v1.5c-1.5.2-2.5 1.1-2.5 2.4 0 1.4.9 2.1 2.7 2.5 1.4.3 1.7.7 1.7 1.3 0 .7-.6 1.1-1.6 1.1-1 0-1.6-.4-1.8-1.2l-1.5.4c.3 1.3 1.3 2 2.9 2.2v1.5h1.6v-1.5c1.6-.2 2.7-1.1 2.7-2.5 0-1.5-.9-2.2-2.9-2.6-1.3-.3-1.6-.6-1.6-1.2 0-.6.5-1 1.4-1 .8 0 1.3.3 1.5 1l1.5-.4c-.3-1.1-1.1-1.8-2.5-2z"
          />
        </svg>
      );
    case "trx":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#EB0029" />
          <path
            fill="#FFF"
            d="M8.4 8.6l15.4 2.8-2.4 2.2-6.6 11.4L8.4 8.6zm2.5 1.8l4.2 10.7 1.3-7.4-5.5-3.3zm7.1 3.7l-1.2 6.8 5.2-8.7-4 1.9zm-5.2-3.9l4.7 2.8 3.6-1.7-8.3-1.1z"
          />
        </svg>
      );
    case "sol":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#141414" />
          <path fill="#14F195" d="M9.5 20.6l2-2h11l-2 2h-11z" />
          <path fill="#9945FF" d="M9.5 13.4l2-2h11l-2 2h-11z" />
          <path fill="#00C2FF" d="M22.5 17l-2-2h-11l2 2h11z" />
        </svg>
      );
    case "bnb":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
          <path
            fill="#FFF"
            d="M16 7.5l2.5 2.5-4.8 4.8-2.5-2.5L16 7.5zm0 17l-2.5-2.5 4.8-4.8 2.5 2.5L16 24.5zM7.5 16l2.5-2.5 2.5 2.5-2.5 2.5L7.5 16zm17 0L22 18.5 19.5 16 22 13.5 24.5 16zM16 13.5l2.5 2.5-2.5 2.5-2.5-2.5 2.5-2.5z"
          />
        </svg>
      );
    case "pol":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#8247E5" />
          <path
            fill="#FFF"
            d="M21.1 12.6c-.4-.2-.9-.2-1.3 0l-3 1.7-2 1.2-3 1.7c-.4.2-.9.2-1.3 0l-2.3-1.3c-.4-.2-.6-.6-.6-1.1v-2.6c0-.5.2-.9.6-1.1l2.3-1.3c.4-.2.9-.2 1.3 0l2.3 1.3c.4.2.6.6.6 1.1v1.7l2-1.1v-1.7c0-.5-.2-.9-.6-1.1l-4.2-2.4c-.4-.2-.9-.2-1.3 0l-4.3 2.4c-.4.2-.6.6-.6 1.1v4.9c0 .5.2.9.6 1.1l4.3 2.4c.4.2.9.2 1.3 0l3-1.7 2-1.1 3-1.7c.4-.2.9-.2 1.3 0l2.3 1.3c.4.2.6.6.6 1.1v2.6c0 .5-.2.9-.6 1.1l-2.3 1.3c-.4.2-.9.2-1.3 0l-2.3-1.3c-.4-.2-.6-.6-.6-1.1v-1.7l-2 1.1v1.7c0 .5.2.9.6 1.1l4.3 2.4c.4.2.9.2 1.3 0l4.3-2.4c.4-.2.6-.6.6-1.1v-4.9c0-.5-.2-.9-.6-1.1l-4.3-2.5z"
          />
        </svg>
      );
    case "arb":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#28A0F0" />
          <path fill="#FFF" d="M16 7l7.5 14.2-2.8 1.5L16 13.6l-4.7 9.1-2.8-1.5L16 7z" />
          <path fill="#1B4D7A" d="M16 16.5l3.6 7-1.9 1-1.7-3.4-1.7 3.4-1.9-1 3.6-7z" />
        </svg>
      );
    case "base":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#0052FF" />
          <circle cx="16" cy="16" r="8.5" fill="#FFF" />
          <rect x="7.5" y="14.6" width="10.5" height="2.8" fill="#0052FF" />
        </svg>
      );
    case "ltc":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#345D9D" />
          <path fill="#FFF" d="M14.3 8.5h3.5l-1.9 7 2.5-.9-.6 2.3-2.5.9-.9 3.2h6.8l-.8 3H10.2l1.6-5.9-2 .7.6-2.3 2-.7 1.9-7.3z" />
        </svg>
      );
    case "xrp":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#23292F" />
          <path
            fill="#FFF"
            d="M9.5 9.5h2.7l3.8 3.9 3.8-3.9h2.7l-5.2 5.3c-.7.7-1.9.7-2.6 0L9.5 9.5zm13 13h-2.7L16 18.6l-3.8 3.9H9.5l5.2-5.3c.7-.7 1.9-.7 2.6 0l5.2 5.3z"
          />
        </svg>
      );
    case "sui":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#4DA2FF" />
          <path
            fill="#FFF"
            d="M16 6.8c-.4 0-.7.2-.9.5l-5.2 7.2a7.5 7.5 0 1 0 12.2 0l-5.2-7.2c-.2-.3-.5-.5-.9-.5zm0 3.2 3.8 5.2a5.2 5.2 0 0 1-.8 7.1c.1-.5.1-1.1 0-1.6-.4-1.7-1.8-2.8-3.6-3.7-1.3-.7-2-1.4-2.2-2.2-.2-.9.1-1.9.8-2.8L16 10z"
          />
        </svg>
      );
    case "xlm":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <circle cx="16" cy="16" r="16" fill="#171917" />
          <circle cx="16" cy="16" r="6" fill="none" stroke="#FFF" strokeWidth="2.1" />
          <path
            stroke="#FFF"
            strokeWidth="2.1"
            strokeLinecap="round"
            d="M7.5 18.8 24.5 10.2M7.5 21.8 24.5 13.2"
          />
        </svg>
      );
  }
}
