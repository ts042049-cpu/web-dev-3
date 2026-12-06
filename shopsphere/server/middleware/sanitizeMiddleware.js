/**
 * Recursively strips MongoDB query operators ($-prefixed keys), dot-notation keys,
 * and prototype-pollution property names from untrusted request payloads.
 */
const stripUnsafeKeys = (value) => {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      stripUnsafeKeys(value[i]);
    }
    return value;
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (
        key.startsWith('$') ||
        key.includes('.') ||
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        delete value[key];
      } else {
        stripUnsafeKeys(value[key]);
      }
    }
  }

  return value;
};

const sanitizeRequest = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    stripUnsafeKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    stripUnsafeKeys(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    stripUnsafeKeys(req.params);
  }
  next();
};

module.exports = {
  sanitizeRequest,
  stripUnsafeKeys,
};
