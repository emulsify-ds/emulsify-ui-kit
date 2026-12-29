/** @file Divide the final ordered checks, including every variant, across CI jobs. */
export function checkShard(value = '1/1') {
  const [index, count] = value.split('/').map(Number);
  if (
    !/^[1-9]\d*\/[1-9]\d*$/u.test(value) ||
    !Number.isSafeInteger(count) ||
    index > count
  )
    throw new Error('Use --shard i/n with 1 <= i <= n.');
  return {
    first: index === 1,
    select(cases) {
      if (count > cases.length)
        throw new Error('More shards than checks. Reduce --shard count.');
      return cases.filter((_, position) => position % count === index - 1);
    },
  };
}
