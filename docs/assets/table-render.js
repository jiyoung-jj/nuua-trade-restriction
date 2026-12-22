// content.json의 표 데이터를 공통 열 규칙으로 렌더링한다.
// 열 폭은 열 종류로만 정해지므로 문서 전체에서 같은 종류의 열이 같은 위치·폭으로 정렬된다.
(() => {
  const COLUMN_WIDTH = { label: '160px', id: '64px', status: '136px', text: '' };
  const BADGE = { ok: 'ok', pr: 'pr', tbd: 'tbd' };

  // 글머리로 보는 줄 머리: "- ", "· ", "1. ", "①안: " 등. 둘째 줄부터 본문 시작 위치에 맞춘다.
  const MARKER = /^((?:[-•·]|\d+[.)]|[①-⑳][^:\s]*:)\s)(.*)$/;

  const inline = (parent, line) => {
    // `코드`만 지원. 나머지는 모두 텍스트로 넣는다.
    line.split(/(`[^`]+`)/).forEach((part) => {
      if (!part) return;
      if (part.startsWith('`') && part.endsWith('`')) {
        const c = document.createElement('code');
        c.textContent = part.slice(1, -1);
        parent.append(c);
      } else parent.append(part.replace(/(\S)·(?=\S)/g, '$1\u2060·')); // 가운뎃점이 줄 첫머리에 오지 않게 함
    });
  };

  const text = (parent, value) => {
    const lines = value.split('\n');
    if (lines.length === 1 && !MARKER.test(value)) return inline(parent, value);
    lines.forEach((line) => {
      const ln = document.createElement('span');
      ln.className = 'ln';
      const m = line.match(MARKER);
      if (m && m[2]) {
        ln.classList.add('hang');
        const mk = document.createElement('span');
        mk.textContent = m[1].trim();
        const body = document.createElement('span');
        inline(body, m[2]);
        ln.append(mk, body);
      } else inline(ln, line);
      parent.append(ln);
    });
  };

  const cell = (td, value) => {
    if (Array.isArray(value)) {
      value.forEach((b) => {
        const s = document.createElement('span');
        s.className = 't ' + (BADGE[b.s] || 'tbd');
        s.textContent = b.t;
        td.append(s);
      });
    } else text(td, String(value));
  };

  const build = (id, t) => {
    const table = document.createElement('table');
    table.className = 'stack';
    table.dataset.table = id;
    const cg = document.createElement('colgroup');
    t.columns.forEach((type) => {
      const col = document.createElement('col');
      col.className = 'col-' + type;
      if (COLUMN_WIDTH[type]) col.style.width = COLUMN_WIDTH[type];
      cg.append(col);
    });
    table.append(cg);
    const thead = table.createTHead().insertRow();
    t.head.forEach((h, i) => {
      const th = document.createElement('th');
      th.className = 'c-' + t.columns[i];
      th.textContent = h;
      thead.append(th);
    });
    const tb = table.createTBody();
    t.rows.forEach((row) => {
      const tr = tb.insertRow();
      row.forEach((v, i) => {
        const td = tr.insertCell();
        td.className = 'c-' + t.columns[i];
        td.dataset.l = t.head[i].split(' · ')[0]; // 모바일 항목명은 "①안"까지만
        cell(td, v);
      });
    });
    return table;
  };

  const fail = (el, msg) => {
    el.className = 'note w';
    el.textContent = msg;
  };

  fetch('content.json')
    .then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then((data) => {
      document.querySelectorAll('[data-table]').forEach((el) => {
        const t = data.tables[el.dataset.table];
        if (!t) return fail(el, '표 데이터 없음: ' + el.dataset.table);
        el.replaceWith(build(el.dataset.table, t));
      });
      document.documentElement.dataset.rendered = 'ok';
    })
    .catch((e) => {
      document.querySelectorAll('[data-table]').forEach((el) => fail(el, '표 데이터를 불러오지 못했습니다(' + e.message + '). 웹 서버로 열어 주세요.'));
      document.documentElement.dataset.rendered = 'error';
    });
})();
