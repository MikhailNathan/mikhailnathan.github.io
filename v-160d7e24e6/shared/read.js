// How long a line has to stay up so everybody can read it: a second to notice it, then 0.4 seconds a word. Never less than `least`. The server and the page both use it.
export const words = text => String(text ?? '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
export const readMs = (text, least = 3000) => Math.max(least, 1000 + words(text) * 400);
