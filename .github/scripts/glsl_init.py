"""Give every bare local declaration in a twigl piece a zero, as WebGL does. Used when rendering with Mesa."""
import re
# twigl pieces rely on GPUs zeroing uninitialised locals; software GL does not, so give every bare declaration a zero
ZERO = {'float': '0.', 'int': '0', 'vec2': 'vec2(0)', 'vec3': 'vec3(0)', 'vec4': 'vec4(0)', 'mat2': 'mat2(0)', 'mat3': 'mat3(0)'}
def split_top(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '([': depth += 1
        if ch in ')]': depth -= 1
        if ch == ',' and depth == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur); return out
def init_body(code):
    res, i = '', 0
    pat = re.compile(r'\b(float|int|vec2|vec3|vec4|mat2|mat3)\s+(?=[A-Za-z_])')
    while True:
        m = pat.search(code, i)
        if not m: res += code[i:]; break
        res += code[i:m.end()]
        # read the declarator list up to the ';' at depth 0 (or ')' that closes an enclosing paren)
        j, depth = m.end(), 0
        while j < len(code):
            ch = code[j]
            if ch in '([': depth += 1
            elif ch in ')]':
                if depth == 0: break
                depth -= 1
            elif ch == ';' and depth == 0: break
            j += 1
        decl = code[m.end():j]
        if '(' in decl.split(',')[0].split('=')[0]:   # a function, not variables
            res += decl
        else:
            parts = split_top(decl)
            res += ','.join(p if '=' in p or not re.fullmatch(r'\s*[A-Za-z_]\w*\s*', p) else p.rstrip() + '=' + ZERO[m.group(1)] for p in parts)
        i = j
    return res
def fix(src):
    a = src.index('void main(){'); return src[:a] + init_body(src[a:])
