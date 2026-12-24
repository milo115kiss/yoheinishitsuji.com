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
    'journal-article': '', 'conference-paper': 'Conference', 'conference-abstract': '',
    'conference-poster': '', 'preprint': 'Preprint', 'book-chapter': 'Chapter', 'book': 'Book',
    'dissertation-thesis': 'Thesis', 'report': 'Report', 'patent': 'Patent', 'data-set': 'Data',
    'conference-presentation': '', 'conference-output': '', 'lecture-speech': '',  # how it was presented is not shown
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


# ---- one capitalisation rule for every entry, whatever ORCID holds ----
# Titles: sentence case. The first word, and the first word after a colon, start with a capital;
# every other word is lower case, except acronyms (two or more capitals, or capitals with digits:
# CCUS, LLMs, H/V, 3D, UK), single capital letters used as symbols (Q, P-wave, large-N),
# words with an inner capital (InSight, arXiv) and the proper nouns below.
PROPER = {w.lower(): w for w in (
    "Moon Moon's Mars Earth Apollo Moho Argentina Chile Malargüe Malarge Neuquén Nazca Hokkaido Japan "
    "Northeast Andes Pacific Atlantic Europe Delft Netherlands Optuna Bayesian Gaussian Fourier "
    "Markov Monte Carlo Sp Python GLSL InSight").split()}
PHRASES = ['North Sea', 'large-N']  # multi-word proper nouns and fixed terms, written this way everywhere
# Venues: the journal's or meeting's own name.
VENUES = {
    'jrg planets': 'Journal of Geophysical Research: Planets',
    'jgr planets': 'Journal of Geophysical Research: Planets',
    'journal of geophysical research planets': 'Journal of Geophysical Research: Planets',
    'journal of geophysical research: planets': 'Journal of Geophysical Research: Planets',
    'geophysics': 'Geophysics',
    'geophysical research abstracts (online)': 'Geophysical Research Abstracts',
}
SMALL = set('a an and as at but by for from in into nor of on or per the to up via vs with'.split())
EDGE = re.compile(r"^([^\w]*)(.*?)([^\w]*)$", re.S)


def _piece(p, first):
    lead, core, tail = EDGE.match(p).groups()
    if not core:
        return p
    low = core.lower()
    if low in PROPER:
        new = PROPER[low]
    elif (sum(c.isupper() for c in core) >= 2
          or (any(c.isdigit() for c in core) and any(c.isupper() for c in core))
          or (len(core) == 1 and core.isupper() and core != 'A')
          or re.search(r'[a-z][A-Z]', core)):
        new = core  # acronym, symbol or inner capital: kept as written
    else:
        new = low
    if first:
        new = new[:1].upper() + new[1:]
    return lead + new + tail


def sentence_case(title):
    letters = [c for c in title if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.8:
        title = title.lower()  # typed in capitals: every word is an ordinary word
    out, first = [], True
    for tok in re.split(r'(\s+)', title):
        if not tok or tok.isspace():
            out.append(tok)
            continue
        parts = re.split(r'([-/])', tok)
        out.append(''.join(x if x in '-/' else _piece(x, first and i == 0) for i, x in enumerate(parts)))
        first = tok.endswith((':', '?', '!'))
    s = ''.join(out)
    for ph in PHRASES:
        s = re.sub(re.escape(ph), ph, s, flags=re.I)
    return s


def venue_case(v):
    if not v or v.lower() in VENUES:
        return VENUES.get((v or '').lower(), v)
    words = v.split(' ')
    if len(words) == 1 and v.isalpha() and v.isupper() and len(v) > 4:
        return v.capitalize()  # GEOPHYSICS -> Geophysics
    out = []
    for i, w in enumerate(words):
        lead, core, tail = EDGE.match(w).groups()
        if core.isalpha() and core.islower() and (i == 0 or core not in SMALL):
            w = lead + core[:1].upper() + core[1:] + tail  # AGU fall meeting -> AGU Fall Meeting
        out.append(w)
    return ' '.join(out)

# ---- a venue ORCID leaves empty is taken from the DOI's own record (Crossref, then DataCite) ----
# Found names are kept in CACHE, so a day when those services can't be reached changes nothing.
CACHE = Path(__file__).resolve().parent.parent / 'data' / 'doi-venues.json'
PREPRINT_SERVERS = {  # DOI prefix -> the name people use for the server
    '10.31223': 'EarthArXiv', '10.33774': 'Cambridge Open Engage', '10.48550': 'arXiv',
    '10.21203': 'Research Square', '10.2139': 'SSRN', '10.31219': 'OSF Preprints',
    '10.1101': 'bioRxiv', '10.20944': 'Preprints.org', '10.22541': 'Authorea', '10.26434': 'ChemRxiv',
}
PLACES = {'Delft University of Technology': 'TU Delft'}


def _get(url):
    req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'yoheinishitsuji.com papers updater'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def _first(x):
    if isinstance(x, list):
        x = x[0] if x else ''
    if isinstance(x, dict):
        x = x.get('name') or x.get('title') or ''
    return clean(x or '')


def doi_venue(doi):
    """The venue named by the DOI's record, or '' when there is none or it can't be read."""
    q = urllib.parse.quote(doi, safe='/')
    try:
        m = _get(f'https://api.crossref.org/works/{q}')['message']
        if m.get('type') == 'posted-content':
            return PREPRINT_SERVERS.get(doi.split('/')[0]) or _first(m.get('institution')) or _first(m.get('publisher'))
        if m.get('type') == 'dissertation':
            return _first(m.get('institution')) or _first(m.get('publisher'))
        return _first(m.get('container-title')) or _first((m.get('event') or {}).get('name'))
    except Exception:
        pass
    try:
        a = _get(f'https://api.datacite.org/dois/{q}')['data']['attributes']
        return _first((a.get('container') or {}).get('title')) or _first(a.get('publisher'))
    except Exception:
        return ''


def fill_venues(items):
    try:
        cache = json.loads(CACHE.read_text(encoding='utf-8'))
    except Exception:
        cache = {}
    new = False
    for w in items:
        if w['venue'] or not w['doi']:
            continue
        key = w['doi'].lower()
        if key not in cache:
            found = doi_venue(w['doi'])
            if not found:
                continue  # keep ORCID's label today, try again tomorrow
            cache[key] = found
            new = True
        w['venue'] = venue_case(venue(cache[key]))
    if new:
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')


# ---- venues by the name people use: no ordinal, no "Proceedings of", no "and Exhibition" ----
SOCIETIES = [  # long name -> short name; (regex, replacement)
    (r'^(?:The )?\S+ Annual Conference of the Japanese Society for Artificial Intelligence$', 'JSAI {y}'),
    (r'^Society of Exploration Geophysicists International Exposition and \S+ Annual Meeting.*$', 'SEG Annual Meeting {y}'),
    (r'^\S+ EAGE Conference (?:and|&) Exhibition.*$', 'EAGE Annual Conference {y}'),
    (r'^.*\b(SIGGRAPH(?: Asia)? \d{4})(?: Conference Papers| Conference| Technical Papers)?\b(.*)$', None),
]
ORDINAL = r'(?:\d+(?:st|nd|rd|th)|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth)'


def short_venue(v, year):
    if not v:
        return v
    for rx, rep in SOCIETIES:
        m = re.match(rx, v, re.I)
        if m and rep is None:  # SIGGRAPH (Asia) YYYY plus its programme: Posters, Art Papers, ...
            part = re.sub(r'^\s*[:\-–]?\s*', '', m.group(2)).strip()
            part = re.sub(r'^(?:Posters?|Talks?|Presentations?)$', '', part, flags=re.I)  # no presentation format
            return (m.group(1) + (' ' + part if part else '')).strip()
        if m:
            return rep.format(y=year).strip()
    s = re.sub(r'^Proceedings of (?:the )?', '', v)
    s = re.sub(r'^(?:The )?' + ORDINAL + r' ', '', s)
    s = re.sub(r'\s*\([^)]*\)\s*$', '', s)  # "(GET 2024)"
    s = re.sub(r' (?:and|&) Exhibition\b', '', s)
    s = re.sub(r'\s+(?:Posters?|Poster Session|Talks?)$', '', s, flags=re.I)  # no presentation format
    if s != v and year and year not in s and re.search(r'Conference|Symposium|Workshop|Meeting|Congress', s):
        s = f'{s} {year}'
    return s

# ---- featured works: the ones picked on the ORCID record, shown first ----
# The public API does not give this choice; ORCID's own record page reads it from featuredWorks.json.
# That read may fail or change, so the last list read is kept in FEATURED_CACHE, and with nothing
# picked (or nothing ever read) the newest works are shown first, as before.
FEATURED_URL = f'https://orcid.org/{ORCID}/featuredWorks.json'
FEATURED_CACHE = Path(__file__).resolve().parent.parent / 'data' / 'featured.json'
FEATURED_LAYOUT = __import__('os').environ.get('ORCID_FEATURED', '0') == '1'


def _pc(x):
    if isinstance(x, dict):
        x = x.get('value')
    return str(x) if x not in (None, '') else ''


def featured_putcodes():
    try:
        data = _get(FEATURED_URL)
        if not isinstance(data, list):
            raise ValueError('not a list')
        picks = sorted(((int(w.get('featuredDisplayIndex') or 0), _pc(w.get('putCode'))) for w in data if isinstance(w, dict)),
                       key=lambda p: p[0])
        codes = [c for i, c in picks if c and i > 0] or [c for i, c in picks if c]
        FEATURED_CACHE.parent.mkdir(parents=True, exist_ok=True)
        old = FEATURED_CACHE.read_text(encoding='utf-8') if FEATURED_CACHE.exists() else ''
        new = json.dumps(codes) + '\n'
        if new != old:
            FEATURED_CACHE.write_text(new, encoding='utf-8')
        return codes
    except Exception as e:
        print('featured works could not be read:', e)
        try:
            return json.loads(FEATURED_CACHE.read_text(encoding='utf-8'))
        except Exception:
            return []

# ---- a small theme name on each featured work, found from its title and venue ----
# (Japanese, English, words that point to it). Up to MAX_THEMES per work, in this order;
# a work on the Moon is Planets, not Earth.
MAX_THEMES = 2
EARTH_PLACES = r'argentina|chile|\bjapan\b|hokkaido|north sea|malarg|neuqu|nazca|andes'
THEMES = [
    ('AI', 'AI', r'learning|neural|\blstm\b|\bllms?\b|vision-language|support[- ]vector|artificial intelligence|\bjsai\b|machine'),
    ('アート', 'Art', r'shader art|generative art|\bglsl\b|\bart\b'),
    ('ゲーム理論', 'Game theory', r'game theory|evolutionary game|game approach|\bgames?\b'),
    ('エネルギー', 'Energy', r'geotherm|hydrogen|carbon|\bccus\b|transmutation|renewable|energy|fusion|lithium|reserve|facies|reservoir|\bwells?\b'),  # facies and reservoirs: resource exploration
    ('惑星', 'Planets', r'\bmoon|lunar|apollo|\bmars\b|planet|regolith'),
    ('地球', 'Earth', r'earthquake|tremor|moho|crust|slab|basin|tectonic|subsurface|' + EARTH_PLACES),
    ('波動', 'Waves', r'wave|seism|interferometr|reflection|elastic|acoustic|impedance|h/v|coda|quality factor|attenuation|\bq estimation|anisotropy|illumination'),
]


def themes(w, lang):
    text = f"{w['title']} {w['venue']}".lower()
    found = [(ja, en) for ja, en, rx in THEMES if re.search(rx, text)]
    if any(en == 'Planets' for _, en in found):
        found = [f for f in found if f[1] != 'Earth']
    found = [ja if lang == 'ja' else en for ja, en in found]
    return found[:MAX_THEMES]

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
        codes = [_pc(w.get('put-code')) for w in sums]
        out.append({'codes': codes, 'title': sentence_case(title), 'url': url, 'doi': doi, 'year': y,
                    'venue': venue_case(venue(clean(val(s, 'journal-title', 'value')))), 'type': s.get('type') or '',
                    'sort': f'{y or "0000"}-{m}-{d}'})
    out.sort(key=lambda w: (w['sort'], w['title']), reverse=True)
    out = out[:LIMIT] if LIMIT else out
    fill_venues(out)
    for w in out:
        w['venue'] = short_venue(w['venue'], w['year'])
    return out


def render(items, lang, featured=()):
    note = ('ORCID から毎日自動で更新' if lang == 'ja' else 'Updated daily from ORCID')
    rows = []
    for w in items:
        t = html.escape(w['title'])
        if w['url']:
            t = f'<a href="{html.escape(w["url"], quote=True)}" target="_blank" rel="noopener">{t}</a>'
        kind = TYPES.get(w['type'], '')
        if w['venue'] and (kind in ('Conference', 'Chapter') or kind.lower() in w['venue'].lower()):
            kind = ''  # the venue already says what it is ("... Conference", "... Posters")
        if w['type'] == 'dissertation-thesis' and w['venue'] in set(PLACES) | set(PLACES.values()):
            kind, w = 'PhD thesis', dict(w, venue=PLACES.get(w['venue'], w['venue']))
        yr = '' if w['year'] and w['year'] in w['venue'] else w['year']
        meta = ' · '.join(html.escape(b) for b in (w['venue'], kind, yr) if b)
        rows.append(f'  <li><span>{t}</span><span class="yr">{meta}</span></li>' if meta else f'  <li><span>{t}</span></li>')
    picks = featured if FEATURED_LAYOUT else []
    top = []
    for i in picks:  # each featured work with its themes in small type above the title
        tags = ' · '.join(html.escape(x) for x in themes(items[i], lang))
        top.append(rows[i].replace('  <li>', f'  <li><span class="yr">{tags}</span>', 1) if tags else rows[i])
    if top:  # the picked works on top; the whole list, newest first, under "Show all"
        label = '主要論文' if lang == 'ja' else 'Featured papers'
        more = f'すべて表示（{len(rows)}件・新しい順）' if lang == 'ja' else f'Show all {len(rows)} works, newest first'
        return (f'{START}\n<p class="mono small">{label}</p>\n<ul class="awards papers">\n' + '\n'.join(top) + '\n</ul>\n'
                f'<details class="code papers-all"><summary>{more}</summary>\n<ul class="awards papers">\n'
                + '\n'.join(rows) + '\n</ul>\n</details>\n' + f'<p class="mono small">{note}</p>\n{END}')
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
    data = fetch()
    if dry:  # preview: show which fields ORCID gives, so new ones (such as featured works) can be used
        keys = {}
        for g in data.get('group') or []:
            for w in g.get('work-summary') or []:
                for k, v in w.items():
                    keys.setdefault(k, set()).add(json.dumps(v)[:80] if not isinstance(v, (dict, list)) else type(v).__name__)
        for k, v in sorted(keys.items()):
            print('field', k, sorted(v)[:12])
        print('group fields', sorted({k for g in data.get('group') or [] for k in g}))
    items = works(data)
    if not items:
        raise SystemExit('ORCID returned no works; leaving the pages as they are')
    for w in items:
        print(w['sort'], '|', w['type'], '|', w['venue'], '|', w['doi'], '|', w['title'])
    print(len(items), 'works')
    changed = []
    codes = featured_putcodes()
    print('featured put-codes:', codes)
    featured = [i for c in codes for i, w in enumerate(items) if c in w['codes']]
    print('featured works:', [items[i]['title'][:50] for i in featured])
    for rel, lang in PAGES.items():
        new = update(root / rel, render(items, lang, featured))
        if new is not None:
            changed.append(rel)
            if not dry:
                (root / rel).write_text(new, encoding='utf-8')
    print('changed:', ', '.join(changed) or 'nothing')


if __name__ == '__main__':
    main()
