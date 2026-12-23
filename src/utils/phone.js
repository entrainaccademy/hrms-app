// "+91 98765-43210", "09876543210" and "9876543210" all become "9876543210"; null when it is not a valid mobile number.
export const normalizeMobile = (value) => {
  const compact = value.replace(/[\s().-]/g, '');
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? match[1] : null;
};
