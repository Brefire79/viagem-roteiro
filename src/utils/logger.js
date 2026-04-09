const isDev = import.meta.env.DEV;

export const logger = {
  debug: (...args) => isDev && console.log(...args),
  warn: (...args) => isDev && console.warn(...args),
  error: (...args) => console.error(...args),
};
