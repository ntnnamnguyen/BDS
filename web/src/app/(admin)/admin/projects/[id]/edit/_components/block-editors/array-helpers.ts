/** Immutably updates the element at `index` inside an array. */
export function updateItemAt<T>(
  items: readonly T[],
  index: number,
  updater: (item: T) => T,
): T[] {
  return items.map((item, itemIndex) =>
    itemIndex === index ? updater(item) : item,
  );
}

/** Immutably removes the element at `index` from an array. */
export function removeItemAt<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

/** Sets an optional property or omits the key when `value` is `undefined`. */
export function setOptionalProp<
  T extends Record<string, unknown>,
  K extends keyof T,
>(obj: T, key: K, value: T[K] | undefined): T {
  if (value === undefined) {
    const next = { ...obj };
    delete next[key];
    return next;
  }
  return { ...obj, [key]: value };
}
