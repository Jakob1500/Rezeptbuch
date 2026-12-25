  // ------------------------------------------------------------------ Instagram-Export (ZIP oder JSON) lesen
  function readZip(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), files = [];
    var eocd = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error("keine ZIP-Datei"));
    var cnt = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true);
    var dec = new TextDecoder();
    for (var n = 0; n < cnt; n++) {
      var nameLen = dv.getUint16(off + 28, true), extra = dv.getUint16(off + 30, true), comLen = dv.getUint16(off + 32, true);
      var method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), local = dv.getUint32(off + 42, true);
      var name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
      if (/saved_(posts|collections)\.json$/.test(name)) {
        var lnl = dv.getUint16(local + 26, true), lex = dv.getUint16(local + 28, true);
        files.push({ name: name, method: method, data: u8.subarray(local + 30 + lnl + lex, local + 30 + lnl + lex + csize) });
      }
      off += 46 + nameLen + extra + comLen;
    }
    return Promise.all(files.map(function (f) {
      if (f.method === 0) return dec.decode(f.data);
      if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("Entpacken nicht möglich"));
      var ds = new DecompressionStream("deflate-raw");
      return new Response(new Blob([f.data]).stream().pipeThrough(ds)).text();
    }));
  }
  function handleExportFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    toast("Export wird gelesen …");
    Promise.all(files.map(function (f) {
      return f.arrayBuffer().then(function (buf) { return /\.zip$/i.test(f.name) || new Uint8Array(buf, 0, 2)[0] === 0x50 ? readZip(buf) : [new TextDecoder().decode(buf)]; });
    })).then(function (parts) {
      var jsons = [].concat.apply([], parts).map(function (t) { try { return jsonLesen(t, 200); } catch (e) { return null; } }).filter(Boolean);
      if (!jsons.length) throw new Error("keine Daten");
      var posts = K.parseInstagramExport(jsons);
      var recipes = [];
      posts.forEach(function (p) {
        var res = A({ caption: p.caption, url: p.url, account: p.account, ownerUrl: p.ownerUrl });
        var like = K.recipeLikelihood(res, p.caption, p.url);
        if (like.recipe) recipes.push({ id: p.id, p: p, res: res, like: like });
      });
      var ids = Object.keys(S.recipes);
      var sorted = K.importNeue(ids, recipes);
      UI.importRes = { posts: posts.length, recipes: recipes.length, known: sorted.vorhanden.length, neu: sorted.neu };
      render();
    }).catch(function (e) { toast("Export konnte nicht gelesen werden: " + e.message); });
  }

