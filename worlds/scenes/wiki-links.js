// Wiki link parser from Betwixt and Between, also used by its story entries.
'use strict';
var Wiki = (() => {
  var k = Object.defineProperty;
  var p = Object.getOwnPropertyDescriptor;
  var x = Object.getOwnPropertyNames;
  var L = Object.prototype.hasOwnProperty;
  var u = (n, e) => {
      for (var s in e) k(n, s, { get: e[s], enumerable: !0 });
    },
    W = (n, e, s, i) => {
      if ((e && typeof e == 'object') || typeof e == 'function')
        for (let t of x(e))
          !L.call(n, t) && t !== s && k(n, t, { get: () => e[t], enumerable: !(i = p(e, t)) || i.enumerable });
      return n;
    };
  var d = (n) => W(k({}, '__esModule', { value: !0 }), n);
  var y = {};
  u(y, { createWikiLinkResolver: () => g, parseWikiLinks: () => h });
  var f = /\[\[([^\]\r\n]+?)\]\]/g;
  function g(n) {
    let e = new Map(n.map((i) => [i.name.toLowerCase(), i])),
      s = new Map(n.map((i) => [i.id, i]));
    return (i) => {
      let t = i.slice(2, -2).replace(/\\\|/g, '|'),
        a = t.trim(),
        r = !a.startsWith('#') && e.has(a.toLowerCase()) ? -1 : t.indexOf('|'),
        o = (r < 0 ? t : t.slice(0, r)).trim(),
        m = r < 0 ? '' : t.slice(r + 1).trim(),
        c = o.startsWith('#'),
        l = (c ? s.get(o.slice(1)) : e.get(o.toLowerCase())) ?? null;
      return { kind: 'link', raw: i, target: o, name: m || (c ? l?.name : o) || o, entity: l };
    };
  }
  function h(n, e) {
    if (!n) return [];
    let s = g(e),
      i = [],
      t = 0;
    for (let a of n.matchAll(f)) {
      let r = a.index ?? 0;
      r > t && i.push({ kind: 'text', text: n.slice(t, r) }), i.push(s(a[0])), (t = r + a[0].length);
    }
    return t < n.length && i.push({ kind: 'text', text: n.slice(t) }), i;
  }
  return d(y);
})();