import { describe, expect, it } from 'vitest';
import { garble } from './noise';

describe('garble', () => {
    it('is deterministic for the same input', () => {
        expect(garble('Udhna Station pe pani bhara hai')).toBe(
            garble('Udhna Station pe pani bhara hai'),
        );
    });

    it('handles empty and short inputs cleanly', () => {
        expect(garble('')).toBe('');
        expect(garble('   ')).toBe('');
        expect(garble('ok')).toBe('ok');
    });
});
