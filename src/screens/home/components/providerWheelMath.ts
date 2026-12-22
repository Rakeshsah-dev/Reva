export const WHEEL_ROW_HEIGHT = 62;
export const WHEEL_WINDOW_ROWS = 5;
export const WHEEL_SETTLE_MS = 160;

export const wheelIndex = (offset: number, count: number, rowHeight = WHEEL_ROW_HEIGHT): number =>
  count > 0 && Number.isFinite(offset) && rowHeight > 0
    ? Math.max(0, Math.min(count - 1, Math.round(offset / rowHeight)))
    : -1;

export const createWheelSettleQueue = (delay = WHEEL_SETTLE_MS) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  return {
    cancel,
    schedule(callback: () => void) {
      cancel();
      timer = setTimeout(() => {
        timer = undefined;
        callback();
      }, delay);
    },
  };
};
