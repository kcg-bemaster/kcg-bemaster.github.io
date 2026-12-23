// 神椿TCG BeMaster のブラウザー版：このページの中で Python（Pyodide）を動かし、画面（ui.html）の要求（/api/...）に答える。
// ui.html の api() は window.BM_LOCAL があればそちらを使う（パソコン版では BM_LOCAL はなく、play.py のサーバーに聞く）。
//   ・Python と numpy は Pyodide の配信元（CDN）から、ゲームのファイルはこのサイトの bm.zip から読む
//   ・記録とデッキコードから作ったデッキは、このブラウザーの IndexedDB に保存する（/bm/userdata）
//   ・デッキコードの公式サイトへの問い合わせは、config.js の中継先（Cloudflare に置いた relay_worker.js）を通す（公式サイトはほかのサイトのページから直接は読めない）
'use strict';
(function () {
  const C = window.BM_CONFIG || {};
  const PYODIDE = C.pyodide || 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
  const LAST = 'bemaster_web_last';            // localStorage: the record of the game on the page, opened again at the next start
  let py = null, bridge = null, stored = true, resumed = false, box = null;
  let made = null;                             // exportRecords(): a zip the share sheet did not take yet (forgotten when a record changes)

  // ---- the box shown while Python is being loaded
  function say(msg, bad) {
    if (!box) {
      box = document.createElement('div');
      box.id = 'bmload';
      box.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(10,13,18,.92);color:#e6ebf2;'
        + 'font:15px/1.6 "Hiragino Sans","Yu Gothic UI","Meiryo",sans-serif;padding:20px';
      const inner = document.createElement('div');
      inner.style.cssText = 'max-width:520px;background:#1a1f29;border:1px solid #343d4f;border-radius:10px;padding:18px 20px;white-space:pre-wrap';
      box.append(inner);
      (document.body || document.documentElement).append(box);
    }
    box.firstChild.style.color = bad ? '#f87171' : '#e6ebf2';
    box.firstChild.textContent = (C.title || '神椿TCG BeMaster') + '\n\n' + msg;
    if (C.notice) {                             // not an official page (make_web.py: NOTICE)
      const n = document.createElement('div');
      n.style.cssText = 'margin-top:14px;font-size:12px;color:#9aa6b8';
      n.textContent = C.notice;
      box.firstChild.append(n);
    }
  }
  function done() { if (box) { box.remove(); box = null; } }

  function script(src) {
    return new Promise((ok, ng) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = () => ng(new Error('読み込めません：' + src));
      document.head.append(s);
    });
  }
  function sync(populate) {
    return new Promise((ok, ng) => py.FS.syncfs(populate, e => (e ? ng(e) : ok())));
  }
  async function save() {                      // what Python wrote into /bm/userdata -> IndexedDB
    if (!stored) return;
    try { await sync(false); } catch (e) { stored = false; alert('記録をこのブラウザーに保存できませんでした（' + e + '）。このページを閉じると、今の対局の記録は消えます。'); }
  }

  async function boot() {
    await new Promise(r => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r()));
    const t0 = performance.now();
    say('準備しています（1/4）：Python を読み込んでいます。\n初めてのときは約 18 MB を読み込むので、少し時間がかかります。2 回目からは速くなります。');
    await script(PYODIDE + 'pyodide.js');
    py = await loadPyodide({indexURL: PYODIDE, env: {PYTHONHASHSEED: '0'}});
    say('準備しています（2/4）：numpy を読み込んでいます。');
    await py.loadPackage('numpy', {messageCallback: () => {}});
    say('準備しています（3/4）：ゲームのファイルを読み込んでいます。');
    const r = await fetch('bm.zip?v=' + encodeURIComponent(C.build || ''));
    if (!r.ok) throw new Error('bm.zip を読み込めません（HTTP ' + r.status + '）');
    py.unpackArchive(await r.arrayBuffer(), 'zip', {extractDir: '/bm'});
    py.FS.mkdirTree('/bm/userdata');
    try {
      py.FS.mount(py.FS.filesystems.IDBFS, {}, '/bm/userdata');
      await sync(true);
    } catch (e) {
      stored = false;
      console.warn('IndexedDB', e);
    }
    say('準備しています（4/4）：デッキと記録を読み込んでいます。');
    py.runPython('import sys\nsys.path[:0] = ["/bm", "/bm/web"]\nimport web_compat\nweb_compat.install()\nimport bridge\nbridge.start()');
    bridge = py.pyimport('bridge');
    await save();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    console.log('BeMaster web: ready in ' + Math.round(performance.now() - t0) + ' ms');
    done();
    if (!stored) alert('このブラウザーでは記録を保存できません（プライベートブラウズなど）。対局はできますが、ページを閉じると記録は消えます。');
  }
  const ready = boot();
  ready.catch(e => say('準備に失敗しました：' + (e && e.message || e) + '\n\nインターネットに接続しているか確かめて、ページを読み込み直してください。'
    + '古いブラウザーでは動かないことがあります。', true));

  function call(path, body) {
    return JSON.parse(bridge.api(path, body == null ? null : JSON.stringify(body)));
  }
  // The official site's answer for a deck code, through the relay; null when it is given to Python, else the words of the error.
  async function askSite(code) {
    if (!C.relay) return 'デッキコードを調べる中継先がまだ設定されていません（config.js の relay）。メニューのデッキと、このブラウザーで一度調べたデッキコードは使えます。';
    let r, text;
    try {
      r = await fetch(C.relay, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({deck_code: code})});
      text = await r.text();
    } catch (e) {
      return '公式サイトに接続できません（中継先：' + (e && e.message || e) + '）。このコードを初めて使うときは、一度だけインターネットで調べます。一度調べたあとは接続しません。';
    }
    if (!r.ok) return '公式サイトがエラーを返しました（HTTP ' + r.status + '）。デッキコード ' + code + ' は調べられませんでした';
    bridge.site(code, text);
    return null;
  }

  async function api(path, body) {
    try { await ready; } catch (e) { return {error: '準備に失敗しました：' + (e && e.message || e)}; }
    await new Promise(r => setTimeout(r, 30));          // the page draws 「考えています」 before Python takes the page's time
    if (!resumed && path.startsWith('/api/state')) {      // the game that was on the page last time, as play.py keeps it while it runs
      resumed = true;
      const last = localStorage.getItem(LAST);
      if (last && bridge.has_record(last)) {
        const d = call('/api/load', {file: last});
        if (!d.error) return d;
      }
    }
    let d = call(path, body);
    for (let i = 0; d && d.need_site && i < 3; i++) {
      const err = await askSite(d.need_site);
      if (err) { d = {error: err}; break; }
      d = call(path, body);
    }
    if (body != null) {
      made = null;
      const f = bridge.last_file();
      if (f) localStorage.setItem(LAST, f);
      await save();
    }
    return d;
  }

  // ---- the records out (a zip) and in (files the person chooses)
  // A browser downloads the zip.  Opened from its icon on the home screen of an iPhone, the page has no place for a download (nothing happens, or the
  // page is gone with no way back: WebKit bugs 275288, 290847), so there the zip goes to the share sheet, where it can be kept (「"ファイル"に保存」).
  function makeZip() {
    const n = bridge.export_to('/tmp/bemaster_export.zip');
    if (!n) return null;
    const data = py.FS.readFile('/tmp/bemaster_export.zip');
    py.FS.unlink('/tmp/bemaster_export.zip');
    const d = new Date(), p = x => String(x).padStart(2, '0');
    const name = 'BeMaster_records_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.zip';
    return {n, file: new File([data], name, {type: 'application/zip'})};
  }
  async function exportRecords() {             // -> the number of records written; words (a string) are thrown when the zip was not kept
    await ready;
    const z = made || makeZip();
    made = null;
    if (!z) return 0;
    if (navigator.standalone === true && navigator.canShare && navigator.canShare({files: [z.file]})) {
      try {
        await navigator.share({files: [z.file]});
      } catch (e) {
        if (e && e.name === 'AbortError') throw '保存しないまま、共有の画面が閉じられました。';
        if (e && e.name === 'NotAllowedError') {   // too long after the press (the zip took its time): the next press has it ready
          made = z;
          throw 'もう一度「記録を書き出す（zip）」を押してください。';
        }
        throw e;
      }
      return z.n;
    }
    const url = URL.createObjectURL(z.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = z.file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return z.n;
  }
  async function importRecords(files) {
    await ready;
    made = null;
    const paths = [], dirs = [];
    let i = 0;
    for (const f of files) {                     // one folder each: the file keeps its own name (a record's name is its id)
      const dir = '/tmp/bemaster_import/' + (i++);
      py.FS.mkdirTree(dir);
      dirs.push(dir);
      const path = dir + '/' + (String(f.name).replace(/[\\/]/g, '_') || 'file');
      py.FS.writeFile(path, new Uint8Array(await f.arrayBuffer()));
      paths.push(path);
    }
    let r;
    try {
      r = JSON.parse(bridge.import_json(JSON.stringify(paths)));
    } finally {
      for (const p of paths) py.FS.unlink(p);
      for (const d of dirs) py.FS.rmdir(d);
    }
    await save();
    return r;
  }

  window.BM_LOCAL = {api, exportRecords, importRecords, ready, get py() { return py; }};     // py: Pyodide itself (to look inside from the console)
})();
