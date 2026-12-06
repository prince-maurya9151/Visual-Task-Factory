const axios = require('axios');

const py = axios.create({ baseURL: process.env.PYTHON_URL, timeout: 180000 });

exports.generate = (count) => py.post('/generate', { count }).then((r) => r.data);

exports.evaluate = (imageB64, question, qtype) =>
  py.post('/evaluate', { image_b64: imageB64, question, qtype }).then((r) => r.data);
