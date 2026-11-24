import { describe, expect, it } from 'vitest';
import { garble } from './noise';

describe('garble', () => {
    it('is deterministic for the same input and seed', () => {
        expect(garble('Udhna Station pe pani bhara hai', 42)).toBe(
            garble('Udhna Station pe pani bhara hai', 42),
        );
    });

    it('handles empty and short inputs cleanly', () => {
        expect(garble('', 1)).toBe('');
        expect(garble('   ', 1)).toBe('');
        expect(garble('ok', 1)).toBe('ok');
    });
});
