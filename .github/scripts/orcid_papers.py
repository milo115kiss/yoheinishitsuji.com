#!/usr/bin/env python3
"""Fill the Papers section of the Science pages from the public ORCID record.

Run by .github/workflows/orcid-papers.yml once a day. It reads the works on
https://orcid.org/0000-0003-0574-5311 through the public API (no key needed),
writes them, newest first, between the two marker comments in
science/index.html and science/jpn.html, and changes nothing when the list is
the same. If the markers are missing it puts them right under the Papers
heading. If ORCID cannot be read, the pages are left as they are.

    python3 .github/scripts/orcid_papers.py [--dry-run] [SITE_DIR]
"""
import html, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ORCID = '0000-0003-0574-5311'
API = f'https://pub.orcid.org/v3.0/{ORCID}/works'
PAGES = {'science/index.html': 'en', 'science/jpn.html': 'ja'}
START, END = '<!-- orcid:papers -->', '<!-- /orcid:papers -->'
LIMIT = int(__import__('os').environ.get('ORCID_LIMIT', '0'))  # 0 = every work
TYPES = {  # ORCID work type -> short label shown after the venue
    'journal-article': '', 'conference-paper': 'Conference', 'conference-abstract': 'Abstract',
    'conference-poster': 'Poster', 'preprint': 'Preprint', 'book-chapter': 'Chapter', 'book': 'Book',
    'dissertation-thesis': 'Thesis', 'report': 'Report', 'patent': 'Patent', 'data-set': 'Data',
    'conference-presentation': 'Talk', 'conference-output': 'Talk', 'lecture-speech': 'Talk',
}
SHOWN = 6  # newest works always in view; the rest open under "Show all"


def venue(v):
    # ORCID conference names often carry the dates and the city: keep the name only
    return re.sub(r'\s+,', ',', v).split(', ')[0].strip(' ,')


def fetch():
    req = urllib.request.Request(API, headers={'Accept': 'application/json', 'User-Agent': 'yoheinishitsuji.com papers updater'})
    last = None
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:  # network hiccup: try again a little later
            last = e
            time.sleep(5 * (i + 1))
    raise SystemExit(f'ORCID could not be read: {last}')


def val(d, *keys):
    for k in keys:
        if not isinstance(d, dict):
            return None
        d = d.get(k)
    return d


def clean(s):
    s = re.sub(r'<[^>]+>', '', s or '')
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


def untrack(url):
    # drop analytics tags that some publishers add to their links (_gl, _ga, utm_..., gclid, fbclid)
    u = urllib.parse.urlsplit(url)
    q = [(k, v) for k, v in urllib.parse.parse_qsl(u.query, keep_blank_values=True)
         if not re.match(r'^(_gl|_ga.*|utm_.*|gclid|fbclid|mc_eid)$', k, re.I)]
    return urllib.parse.urlunsplit(u._replace(query=urllib.parse.urlencode(q, safe=':/')))


def works(data):
    out, seen = [], set()
    for g in data.get('group') or []:
        sums = g.get('work-summary') or []
        if not sums:
            continue
        s = sums[0]  # ORCID lists the preferred version of a work first
        title = clean(val(s, 'title', 'title', 'value'))
        if not title:
            continue
        ids = {}
        for src in [g] + sums:
            for e in (val(src, 'external-ids', 'external-id') or []):
                t, v = (e.get('external-id-type') or '').lower(), (e.get('external-id-value') or '').strip()
                if t and v and e.get('external-id-relationship', 'self') == 'self':
                    ids.setdefault(t, v)
        doi = ids.get('doi', '')
        doi = re.sub(r'^(https?://)?(dx\.)?doi\.org/|^doi:\s*', '', doi, flags=re.I).strip()
        key = doi.lower() or re.sub(r'[^a-z0-9]', '', title.lower())
        tkey = re.sub(r'[^a-z0-9]', '', title.lower())
        if key in seen or tkey in seen:
            continue
        seen.update({key, tkey})
        url = f'https://doi.org/{doi}' if doi else (val(s, 'url', 'value') or '')
        if url and not re.match(r'^https?://', url):
            url = ''
        url = untrack(url)
        y = val(s, 'publication-date', 'year', 'value') or ''
        m = val(s, 'publication-date', 'month', 'value') or '00'
        d = val(s, 'publication-date', 'day', 'value') or '00'
        out.append({'title': title, 'url': url, 'doi': doi, 'year': y,
                    'venue': venue(clean(val(s, 'journal-title', 'value'))), 'type': s.get('type') or '',
                    'sort': f'{y or "0000"}-{m}-{d}'})
    out.sort(key=lambda w: (w['sort'], w['title']), reverse=True)
    return out[:LIMIT] if LIMIT else out


def render(items, lang):
    note = ('ORCID から毎日自動で更新' if lang == 'ja' else 'Updated daily from ORCID')
    rows = []
    for w in items:
        t = html.escape(w['title'])
        if w['url']:
            t = f'<a href="{html.escape(w["url"], quote=True)}" target="_blank" rel="noopener">{t}</a>'
        meta = ' · '.join(html.escape(b) for b in (w['venue'], TYPES.get(w['type'], ''), w['year']) if b)
        rows.append(f'  <li><span>{t}</span><span class="yr">{meta}</span></li>' if meta else f'  <li><span>{t}</span></li>')
    out = f'{START}\n<ul class="awards papers">\n' + '\n'.join(rows[:SHOWN]) + '\n</ul>\n'
    if len(rows) > SHOWN:
        more = f'すべて表示（{len(rows)}件）' if lang == 'ja' else f'Show all {len(rows)} works'
        out += (f'<details class="code papers-all"><summary>{more}</summary>\n<ul class="awards papers">\n'
                + '\n'.join(rows[SHOWN:]) + '\n</ul>\n</details>\n')
    return out + f'<p class="mono small">{note}</p>\n{END}'


def update(path, block):
    s = path.read_text(encoding='utf-8')
    if START in s and END in s:
        new = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda _: block, s, count=1, flags=re.S)
    else:
        m = re.search(r'<h2 id="papers">[^<]*</h2>\n', s)
        if not m:
            raise SystemExit(f'{path}: no Papers heading found')
        new = s[:m.end()] + block + '\n' + s[m.end():]
    if new != s:
        return new
    return None


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    root = Path(args[0] if args else '.')
    items = works(fetch())
    if not items:
        raise SystemExit('ORCID returned no works; leaving the pages as they are')
    for w in items:
        print(w['sort'], '|', w['type'], '|', w['venue'], '|', w['doi'], '|', w['title'])
    print(len(items), 'works')
    changed = []
    for rel, lang in PAGES.items():
        new = update(root / rel, render(items, lang))
        if new is not None:
            changed.append(rel)
            if not dry:
                (root / rel).write_text(new, encoding='utf-8')
    print('changed:', ', '.join(changed) or 'nothing')


if __name__ == '__main__':
    main()
