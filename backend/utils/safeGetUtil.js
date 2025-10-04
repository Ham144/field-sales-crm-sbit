const safeGet = (row, idx) =>
  row && row.values && Array.isArray(row.values) ? row.values[idx] : undefined;

export default safeGet;
