/**
 * Deterministic speech-noise simulation for testing/demo robustness.
 */
export function garble(text: string, seed: number = 1): string {
    const trimmed = (text ?? '').trim();
    if (trimmed.length === 0) return '';
    const words = trimmed.split(/\s+/);
    if (words.length === 1 && words[0].length <= 3) return words[0];

    let hash = (2166136261 ^ (seed | 0)) >>> 0;
    for (let i = 0; i < trimmed.length; i++) {
        hash ^= trimmed.charCodeAt(i);
        hash = Math.imul(hash, 16777619) >>> 0;
    }

    const idx = hash % words.length;
    const target = words[idx];
    if (target.length <= 2) return words.join(' ');
    const cut = 1 + ((hash >>> 4) % (target.length - 1));
    words[idx] = target.slice(0, cut) + target.slice(cut + 1);
    return words.join(' ');
}
