import {providerOrderKey} from '../src/lib/providerOrder';
import useCopperHeroStore, {COPPER_HERO_ACCENT, normalizeCopperHeroAccent} from '../src/lib/zustand/copperHeroStore';
import {createWheelSettleQueue, WHEEL_ROW_HEIGHT, WHEEL_SETTLE_MS, wheelIndex} from '../src/screens/home/components/providerWheelMath';

describe('Copper Cinema Home', () => {
  it('keeps copper as fallback and makes a dark artwork accent readable', () => {
    expect(normalizeCopperHeroAccent('bad color')).toBe(COPPER_HERO_ACCENT);
    expect(normalizeCopperHeroAccent('#222222')).toBe(COPPER_HERO_ACCENT);
    expect(normalizeCopperHeroAccent('#124274')).toBe('#839CB6');
    expect(normalizeCopperHeroAccent('#53A9E8')).toBe('#53A9E8');
  });

  it('publishes a valid changing Home accent and resets to copper', () => {
    useCopperHeroStore.getState().setAccent('#52B7EF');
    expect(useCopperHeroStore.getState().accent).toBe('#52B7EF');
    useCopperHeroStore.getState().setAccent();
    expect(useCopperHeroStore.getState().accent).toBe(COPPER_HERO_ACCENT);
  });

  it('finds the nearest row without walking beyond installed providers', () => {
    expect(wheelIndex(WHEEL_ROW_HEIGHT * 2.48, 10)).toBe(2);
    expect(wheelIndex(WHEEL_ROW_HEIGHT * 2.52, 10)).toBe(3);
    expect(wheelIndex(-1000, 10)).toBe(0);
    expect(wheelIndex(1000, 4)).toBe(3);
    expect(wheelIndex(15, 0)).toBe(-1);
    expect(wheelIndex(138, 10, 46)).toBe(3);
  });

  it('only applies the last provider after scrolling settles, and cancels on dismissal', () => {
    jest.useFakeTimers();
    try {
      const queue = createWheelSettleQueue();
      const apply = jest.fn();
      queue.schedule(() => apply('one'));
      jest.advanceTimersByTime(WHEEL_SETTLE_MS - 10);
      queue.schedule(() => apply('two'));
      jest.advanceTimersByTime(WHEEL_SETTLE_MS - 1);
      expect(apply).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1);
      expect(apply).toHaveBeenCalledTimes(1);
      expect(apply).toHaveBeenCalledWith('two');
      queue.schedule(() => apply('three'));
      queue.cancel();
      jest.runOnlyPendingTimers();
      expect(apply).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not conflate providers with the same identifier from different repos', () => {
    const a = {value: 'example', source: {author: 'first', url: ''}};
    const b = {value: 'example', source: {author: 'second', url: ''}};
    expect(providerOrderKey(a)).not.toBe(providerOrderKey(b));
  });
});
