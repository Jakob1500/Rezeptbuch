// Hilfe für Tests: Kamera-Erklärung (24d-kamera.js) einmal bestätigen, falls sie dasteht
module.exports = async p => { const k = await p.$('#layer [data-a="kamera-ok"]'); if (k) { await p.evaluate(() => document.querySelector('#layer [data-a="kamera-ok"]').click()); await p.waitForTimeout(500); } };
