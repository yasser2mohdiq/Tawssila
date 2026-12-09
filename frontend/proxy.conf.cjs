module.exports = {
  '/api': {
    target: 'http://localhost:8080',
    secure: false,
    changeOrigin: true,
    // The browser calls this dev server same-origin; keep the API hop on an allowed local origin.
    headers: {
      Origin: 'http://localhost:4200',
    },
  },
};
