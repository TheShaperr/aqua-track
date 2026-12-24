const queues = new Map<string, Promise<unknown>>();

/**
 * Runs async tasks with the same key strictly one after another.
 *
 * Needed for everything that reads a list from AsyncStorage, changes it and
 * writes it back: overlapping tasks would overwrite each other's changes.
 *
 * @param key - tasks with the same key wait for each other
 * @param task - async function to run
 */
const runExclusive = <T>(key: string, task: () => Promise<T>): Promise<T> => {
  const previous = queues.get(key) ?? Promise.resolve();
  const current = previous.then(task, task);
  queues.set(key, current);
  return current;
};

export { runExclusive };
