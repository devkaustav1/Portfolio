"""Translate the film's drawing code (grid-source/art/opening.py) into JavaScript, and make its world solid.

The falls used to be 115 MB of pictures. They are drawn by a few hundred lines of Python, so the page can
simply draw them itself: sharp on every screen, and at any moment between two frames. The other three scene
files are older copies of opening.py; on the frames the site shows they draw exactly the same, which
`check_film.py` proves against the original for every frame.

The site then departs from it: since the landing is made of solid blocks, so is what flies past him in the falls.
All of that is in `CHANGES` below and in src/film/solids.ts. The check compares the translation without it.

    python tools/translate_film.py        # writes src/film/film.js
    python tools/check_film.py            # compares the plain translation with the original, stroke by stroke

What the code draws with (`rect`, `path`, `g` ...) is written by hand in src/film/pen.ts.
"""
import ast, json, re, struct, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent.parent / '.local-render-deps'))
SOURCE, OUT = ROOT / 'grid-source' / 'art' / 'opening.py', ROOT.parent / 'src' / 'film' / 'film.js'
FONT = ROOT / 'grid-source' / 'DejaVuSans-Bold.ttf'

# Drawn by the pen, or only needed to make files.
PEN = {'g', 'paint', 'rect', 'ell', 'pol', 'line', 'path', 'pathcompile', 'dots', 'label', 'color', 'rgb', 'frame', 'curve', 'key', 'k', 'mix', 'sat', 'sm', 's', 'fl', 'pt', 'seg'}
# Few lines, full of number arrays: clearer by hand.
HAND = {
    'track': '''function track() {
  if (J < 72) { const p = phase(), u = ramp(); return [mix(886 + 13 * sin(p), 805, u), mix(365 + 11 * sin(p * 2), 320, u), mix(.526 + .012 * sin(p), 1.47, u), mix(-68 + 6 * sin(p) + 2 * sin(3 * p), -35, u)]; }
  const [x, y, z, r] = base_track(), amp = span(104, 119) * (1 - span(136, 149)); return [x + amp * 88, y - amp * 24, z + amp * .81, r + amp * 37];
}''',
    'base_track': '''function base_track() {
  const o = oldtrack();
  if (F >= 0 && F < 45) { const u = span(0, 31); [805 - 5.6 * F, 320 + F * 1.6, 1.47 - .012 * F, -35 - .73 * F].forEach((v, i) => { o[i] = mix(v, o[i], u); }); }
  if (F > 355) o[1] += 11 * span(360, 368) * (1 - span(368, 377)); return o;
}''',
    'poses': '''function poses() {
  const u = baseposes();
  if (J < 72) { const p = phase(), e = 1 - ramp(); [7 * sin(2 * p), 8 * cos(2 * p), 10 * sin(2 * p), 14 * cos(2 * p), 12 * cos(p), 9 * cos(p), 34 * sin(2 * p), 12 * cos(2 * p), -8 * sin(2 * p), 6 * sin(p), -14 * sin(2 * p), 22 * sin(p)].forEach((v, i) => { u[4 + i] += v * e; }); }
  const h = span(85, 101) * (1 - span(123, 128)), a = span(-31, 0);
  [-82, -2, -43, -29].forEach((v, i) => { u[i] = mix(mix(v, u[i], a), [-85, 7, -34, -17][i], h); }); return u;
}''',
    'phase': 'function phase() { return tau * mod(J + late, 72) / 72; }',
    'hero_outline': 'function hero_outline() { outline(hero); }',
    'scene': None, 'world': None, 'easter#0': None,
}
# Where the site departs from the film: (what the translation says, what the site says), or (from, up to, what comes in between).
CHANGES = [
    # On the ground at the end he can be posed freely (src/closing/antics.ts): the same parts, at any joints.
    ("  function hero(){let ", """  /** Him in a pose of its own. All joints are places in his own frame, whose middle is his chest; index 0 is the arm with the letter and the leg he kneels on. */
  function body(p) {
    g(p.x, p.y, p.r, p.sx, p.sy); path("M-34 50 L32 50 L35 75 L0 89 L-34 72Z", D, K, 3);
    for (const j of [1, 0]) { limb([18 * (j * 2 - 1), 56], p.knee[j], 0); limb(p.knee[j], p.foot[j], 1); shoe(p.foot[j], p.shoe[j], j ? -1 : 1); }
    for (const j of [1, 0]) {
      const side = j * 2 - 1, a = seg(p.elbow[j], p.hand[j])[2]; limb([39 * side, -39], p.elbow[j], 2); limb(p.elbow[j], p.hand[j], 3);
      if (j) { g(...p.hand[j], a); rect(-10, -11, 20, 8); ell(2, -7, 6, 6, G, K, 1.5); ell(2, -7, 3.5, 3.5, K); back(); } hand(p.hand[j], a, side, !j && p.holds, 1);
    }
    torso(); tie(); head(p.head); back();
  }
  /** The letter, wherever it is by then. */
  function mail([x, y, turn, size]) { g(x, y, turn, size); rect(-53, -32, 106, 64, W, K, 3); pol([[-53, 32], [0, -6], [53, 32]], L, K, 2); pol([[-53, -32], [0, 8], [53, -32]], W, K, 2); path("M0 16 C-32-4 -8-13 0-4 C8-13 32-4 0 16", R); back(); }
  function hero(){if(act){body(act);return;}let """),
    ("a=key(T1)[0];", "a=(act?act.tie:key(T1)[0]);"),
    ("  function joke(){let ", "  function joke(){if(act){if(act.mail){mail(act.mail);}return;}let "),
    ("    figure() {", "    /** From now on he is in this pose, wherever the film is; `null` gives him back to it. */\n    pose(p) { act = p; },\n    figure() {"),
    # While the scrolling rests, the air goes on streaming: right on the backdrop, under everything that is solid.
    ("looping = false;\n", "looping = false, flow = 0, under = null, act = null;\n  const beneath = () => { if (under) { g(); under(); back(); } };\n"),
    ("    /** Everything behind him. */\n    behind() {\n", "    /** How far the air has gone on by itself, in rounds. It never jumps back. */ drift(v) { flow = v; },\n    /** Everything behind him. `streaks` draws what lies on the backdrop, below all the rest. */\n    behind(streaks = null) {\n      under = streaks;\n"),
    ("      if (J < 72) { if (J > 41", "      if (J < 72) { beneath(); if (J > 41"),
    ("for(i=0;i<11;i++){x=rng.uniform(-270,140);", "beneath();for(i=0;i<11;i++){x=rng.uniform(-270,140);"),
    ('speeds(rng,148,[B,V,"#143172",B],72,860,(t*.44),.94,.47);', 'beneath();speeds(rng,148,[B,V,"#143172",B],72,860,((t*.44)+flow),.94,.47);'),
    ("speeds(dice(17),135,[K,W,W],max(145,(640-(790*(t-.45)))),780,(t*1.1),1.25,.75);", "speeds(dice(17),135,[K,W,W],max(145,(640-(790*(t-.45)))),780,((t*1.1)+flow),1.25,.75);"),
    # The flat rays, ribbons and balls are bars, bands and blocks. In slow motion they go on when the scrolling rests.
    ("dice, spline, mod, whole })", "dice, spline, mod, whole, solid })"),
    ("if((t<4.52)){for(j=0;j<34;j++)", "if((t>5.15)){a=s(5.15,5.75);", "if((t<4.52)){back();solid.look(dx,dy);solid.bars(t,(flow*.25),radians(((t-3)*65)),fade);solid.bands(t,(flow*.25),fade);g(dx,dy,((t-3)*65));}"),
    ("  function orbs(front){", "\n", "  /** Blocks of the town that fall with him, grey ones in the shaft. */\n  function orbs(front, grey = false) { g(); if (grey) solid.look(640, 418); else solid.look(key(T7)[0], key(T8)[0]); solid.things(t, flow * .25, s(3.92, 4.48), front, grey); back(); }"),
    ("inkworld(); if (t > 2.22) iris(); }", "inkworld(); if (t > 1.05) orbs(false, true); if (t > 2.22) iris(); }"),
    # The towers, the stairs, the beams of the burst and of the portal get sides, the signs get a thickness.
    ("rect(w,-31,140,1900,K);", 'rect(w,-32,140,1901,"#b9b6af",K,4);'),
    # The papers from the folder come out behind him instead of crossing his face.
    ("function folder(){", "function folder(slips = false){"), ("if((J>=232)){g(X,Y,angle,z", "if((!slips&&(J>=232))){g(X,Y,angle,z"), ("if((0<F&&F<=136)){for(i=0;i<5;", "if((slips&&(0<F&&F<=136))){for(i=0;i<5;"),
    ("exitportal(); impact(); scraps();", "exitportal(); impact(); scraps(); folder(true);"),
    # The waves behind the stairs are gone before the yellow rays come, or they look like cracks in them.
    ("if(!fg){for(i=-18;", "if((!fg&&(t<5.2))){for(i=-18;"), ("(1.4*u)", "((1.4*u)*(1-s(4.95,5.2)))"),
    ("if((mod(i,4)===0)){line([[(w+3),(y-23)],[(w+130),(y-23)]],G,8);}", "rect((w+13),(y-28),114,25);if((mod((i+z),5)===0)){rect((w+55),(y-28),32,25,W);}"),
    ("line([[0,0],[w,-32]],W,3);line([[0,1],[0,1900]],L,4);", 'rect((w+47),-24,8,1893,"#b9b6af");rect((w+87),-24,8,1893,"#b9b6af");line([[0,0],[w,-32]],W,3);line([[0,1],[0,1900]],L,4);'),
    ("q=((-y*.099)-(.1*x));", "back();}back();}", "col=solid.tones((i+(b*2)));pol([[(-w*.54),0],[w,4],[w,44],[(-w*.54),43]],col[1],K,2.2);pol([[-w,-h],[(-w*.54),0],[(-w*.54),43],[-w,2]],col[2],K,2.2);pol([[-w,-h],[(w*.43),(-h+9)],[w,4],[(-w*.54),0]],col[0],K,2.2);"),
    ("pol([[d,(-d*.08)],[b,(-b*.13)],[b,(b*.15)],[d,(d*.16)]],", "back();}back();}", "cl=solid.tones(floor((rng.random()*12)));pol([[d,(d*.16)],[b,(b*.15)],[(b*1.02),(b*.205)],[(d*1.02),(d*.21)]],cl[2],K,2);pol([[d,(-d*.08)],[b,(-b*.13)],[b,(b*.15)],[d,(d*.16)]],cl[1],K,2);"),
    ("pol([pt(17,m),pt(1100,(m-w)),pt(1100,(m+w))],Y);", 'pol([pt(17,m),pt(1100,(m+w)),pt(1100,((m+w)+(.034*a)))],"#c98a00",K,(2*s(5.15,5.45)));pol([pt(17,m),pt(1100,(m-w)),pt(1100,(m+w))],Y,K,(2*s(5.15,5.45)));'),
    ("ell(0,0,(35*a),(35*a),E);", "ell(0,0,(35*a),(35*a),W,K,2);"),
    ("rect(-173,-44,364,107,K);rect(-183,-54,365,109,W,K,4);", 'slab(-183,-54,365,109,13,W,R,"#a91b14",4);'),
    ("rect(-154,-50,333,140,K);rect(-165,-61,332,140,I,K,4);", 'slab(-165,-61,332,140,13,I,"#2f42ff","#1b27a8",4);'),
    ("rect(-37,30,74,33,K);rect(-41,26,74,33,Y,K,2);", 'slab(-41,26,74,33,6,Y,"#d99300","#a86f00",2);'),
    ("  function stairs(fg){", "  /** A board of some thickness, seen from its front, a little from the right and from below. */\n  function slab(x, y, w, h, d, front, beside, below, line) { pol([[x + w, y], [x + w + d, y + d], [x + w + d, y + h + d], [x + w, y + h]], beside, K, line); pol([[x, y + h], [x + w, y + h], [x + w + d, y + h + d], [x + d, y + h + d]], below, K, line); rect(x, y, w, h, front, K, line); }\n  function stairs(fg){"),
    ("    /** What pops up around him. */\n", "    /** Where something pops up around him: its middle, half its width, and how much it can make room for him on a narrow screen. */\n    prop: () => F > 1 && F < 40 ? [214, 205, -190] : F > 74 && F < 124 ? [1010, 125, -150] : F > 202 && F < 246 ? [1045, 215, -230] : F > 249 && F < 290 ? [193, 110, 190] : null,\n    /** What pops up around him. */\n"),
    # In the colours of the landing. Only the flying saucer keeps its green light.
    ("V = '#6754ff'", "V = '#4657ff'"), ("P = '#fa477d'", "P = '#ff78b0'"),
]
PINK = ('exitportal', 'iris')
EXACT = {'pts + q[::-1]': 'pts.concat(q.slice().reverse())', 'sorted(parts)': 'parts.sort(byPlace)', 'poses().reshape(8, 2)': 'pairs(poses())', 'round(F)': 'whole(F)'}
FUNCTIONS = {'max': 'max', 'min': 'min', 'abs': 'abs', 'int': 'Math.trunc', 'float': ''}
CAIRO = {'move_to': 'moveTo', 'line_to': 'lineTo', 'curve_to': 'curveTo', 'close_path': 'closePath', 'scale': 'stretch', 'clip': 'clip', 'save': 'g', 'restore': 'back'}
OPS = {ast.Add: '+', ast.Sub: '-', ast.Mult: '*', ast.Div: '/'}
COMPARE = {ast.Lt: '<', ast.LtE: '<=', ast.Gt: '>', ast.GtE: '>=', ast.Eq: '===', ast.NotEq: '!=='}
tables = []


def number(v):
    if isinstance(v, bool): return 'true' if v else 'false'
    text = repr(v); text = re.sub(r'^(-?)0\.', r'\1.', text); return re.sub(r'\.0$', '', text)


def text_of(v): return json.dumps('#' + v if re.fullmatch('[0-9a-f]{6}', v) else v, ensure_ascii=False)


def constant(node):
    try: return ast.literal_eval(node)
    except ValueError: return None


def table(rows):
    text = json.dumps(rows, separators=(',', ':')); text = re.sub(r'(?<![\d.])0\.(?=\d)', '.', text).replace('.0,', ',').replace('.0]', ']')
    if text not in tables: tables.append(text)
    return f'T{tables.index(text)}'


def ex(n):
    """An expression. Everything that is not a single thing comes in brackets."""
    text = ast.unparse(n)
    if text in EXACT: return EXACT[text]
    if isinstance(n, ast.Constant): return 'null' if n.value is None else text_of(n.value) if isinstance(n.value, str) else number(n.value)
    if isinstance(n, ast.Name): return n.id
    if isinstance(n, ast.BinOp):
        a, b = ex(n.left), ex(n.right)
        if type(n.op) in OPS: return f'({a}{OPS[type(n.op)]}{b})' if not b.startswith('-') else f'({a}{OPS[type(n.op)]}({b}))'
        if isinstance(n.op, ast.Pow): return f'pow({a},{b})'
        if isinstance(n.op, ast.Mod): return f'mod({a},{b})'
        if isinstance(n.op, ast.FloorDiv): return f'floor({a}/{b})'
    if isinstance(n, ast.UnaryOp):
        v = ex(n.operand)
        if isinstance(n.op, ast.USub): return f'-{v}' if not v.startswith('-') else f'-({v})'
        if isinstance(n.op, ast.Not): return f'!{v}'
    if isinstance(n, ast.BoolOp): return '(' + ('&&' if isinstance(n.op, ast.And) else '||').join(ex(v) for v in n.values) + ')'
    if isinstance(n, ast.Compare):
        parts, left = [], n.left
        for op, right in zip(n.ops, n.comparators):
            if isinstance(op, ast.In): parts.append(f'{ex(right)}.includes({ex(left)})')
            elif isinstance(op, ast.Is): parts.append(f'{ex(left)}==null')
            else: parts.append(f'{ex(left)}{COMPARE[type(op)]}{ex(right)}')
            left = right
        return '(' + '&&'.join(parts) + ')'
    if isinstance(n, ast.IfExp): return f'({ex(n.test)}?{ex(n.body)}:{ex(n.orelse)})'
    if isinstance(n, (ast.Tuple, ast.List)): return '[' + ','.join(ex(v) for v in n.elts) + ']'
    if isinstance(n, ast.Starred): return f'...{ex(n.value)}'
    if isinstance(n, ast.Subscript):
        if isinstance(n.slice, ast.Slice):
            lo, hi = n.slice.lower, n.slice.upper; return f"{ex(n.value)}.slice({ex(lo) if lo else 0}{',' + ex(hi) if hi else ''})"
        return f'{ex(n.value)}[{ex(n.slice)}]'
    if isinstance(n, ast.ListComp):
        c = n.generators[0]; assert len(n.generators) == 1 and not c.ifs; return f'{ex(c.iter)}.map(({arg(c.target)})=>{ex(n.elt)})'
    if isinstance(n, ast.Call):
        f = ast.unparse(n.func)
        if f == 'random.Random': return f'dice({ex(n.args[0])})'
        if f in ('key', 'k') and all(constant(a) is not None for a in n.args):
            v = [constant(a) for a in n.args]; return f'key({table(v)})' if f == 'key' else f'key({table([list(p) for p in zip(v[0::2], v[1::2])])})[0]'
        if f.endswith('.copy'): return f'copies({ex(n.func.value)})'
        if f.startswith('c.'): return f"{CAIRO[f[2:]]}({','.join(ex(a) for a in n.args)})"
        if f.endswith('.append'): return f'{ex(n.func.value)}.push({ex(n.args[0])})'
        if f == 'rect' and len(n.args) == 5 and ast.unparse(ast.Tuple(n.args[:4], ast.Load())) == '(0, 0, 1280, 720)': return f'full({ex(n.args[4])})'
        assert not n.keywords, text
        args = ','.join(ex(a) for a in n.args)
        if f in FUNCTIONS: return f'{FUNCTIONS[f]}({args})'
        return f'{ex(n.func)}({args})'
    if isinstance(n, ast.Attribute): return f'{ex(n.value)}.{n.attr}'
    raise NotImplementedError(ast.dump(n))


def arg(n): return n.id if isinstance(n, ast.Name) else '[' + ','.join(arg(v) for v in n.elts) + ']'


class Body:
    """Statements of one function. `open` counts the places (`with g(...)`) to leave again before a return, a break or a continue."""
    def __init__(self): self.open = 0; self.loops = []

    def all(self, nodes): return ''.join(self.one(n) for n in nodes)

    def block(self, nodes): return '{' + self.all(nodes) + '}'

    def one(self, n):
        leave = lambda k: 'back();' * k
        if isinstance(n, ast.Expr):
            if isinstance(n.value, ast.Constant): return ''
            return ex(n.value) + ';'
        if isinstance(n, ast.Assign):
            target = n.targets[0]
            if isinstance(target, (ast.Tuple, ast.List)):
                # a,b=1,2 one after the other where nothing on the right needs what is on the left
                if isinstance(n.value, ast.Tuple) and all(isinstance(x, ast.Name) for x in target.elts) and not any(x.id in {y.id for y in ast.walk(v) if isinstance(y, ast.Name)} for x in target.elts for v in n.value.elts):
                    return ''.join(f'{x.id}={ex(v)};' for x, v in zip(target.elts, n.value.elts))
                return f'{arg(target)}={ex(n.value)};'
            return f'{ex(target)}={ex(n.value)};'
        if isinstance(n, ast.AugAssign): return f'{ex(n.target)}{OPS[type(n.op)]}={ex(n.value)};'
        if isinstance(n, ast.If):
            return f'if({ex(n.test)}){self.block(n.body)}' + (f'else{self.block(n.orelse)}' if n.orelse else '')
        if isinstance(n, ast.With):
            call = n.items[0].context_expr; assert ast.unparse(call.func) == 'g'
            self.open += 1; inner = self.all(n.body); self.open -= 1
            return f"g({','.join(ex(a) for a in call.args)});{inner}back();"
        if isinstance(n, ast.For):
            it, f = n.iter, ast.unparse(n.iter.func) if isinstance(n.iter, ast.Call) else ''
            self.loops.append(self.open)
            if f == 'range':
                a = [ex(v) for v in it.args]; lo, hi = (a[0], a[1]) if len(a) > 1 else ('0', a[0]); v = n.target.id
                out = f'for({v}={lo};{v}<{hi};{v}++){self.block(n.body)}'
            elif f == 'enumerate': out = f'for({arg(n.target)} of {ex(it.args[0])}.entries()){self.block(n.body)}'
            else: out = f'for({arg(n.target)} of {ex(it)}){self.block(n.body)}'
            self.loops.pop(); return out
        if isinstance(n, ast.Return): return leave(self.open) + f"return{' ' + ex(n.value) if n.value else ''};"
        if isinstance(n, ast.Continue): return leave(self.open - self.loops[-1]) + 'continue;'
        if isinstance(n, ast.Break): return leave(self.open - self.loops[-1]) + 'break;'
        if isinstance(n, ast.Pass): return ''
        if isinstance(n, ast.FunctionDef): return function(n)
        raise NotImplementedError(ast.dump(n))


def function(n):
    names, inner = [], {id(y) for x in ast.walk(n) if isinstance(x, (ast.FunctionDef, ast.ListComp)) and x is not n for y in ast.walk(x)}
    for x in ast.walk(n):
        if id(x) not in inner and isinstance(x, ast.Name) and isinstance(x.ctx, ast.Store) and x.id not in names: names.append(x.id)
    a = n.args; free = [None] * (len(a.args) - len(a.defaults)) + a.defaults; args = [x.arg + (f'={ex(d)}' if d is not None else '') for x, d in zip(a.args, free)]
    names = [x for x in names if x not in {v.arg for v in a.args}]
    return f"function {n.name}({','.join(args)}){{{'let ' + ','.join(names) + ';' if names else ''}{Body().all(n.body)}}}"


def letters(texts):
    """The labels' letters as outlines, in units of a thousandth of their size: read straight from the font file."""
    data = FONT.read_bytes(); u16 = lambda at: struct.unpack_from('>H', data, at)[0]; i16 = lambda at: struct.unpack_from('>h', data, at)[0]; u32 = lambda at: struct.unpack_from('>I', data, at)[0]
    where = {data[12 + 16 * i:16 + 16 * i].decode(): u32(20 + 16 * i) for i in range(u16(4))}
    em, wide = u16(where['head'] + 18), u16(where['head'] + 50); long_ones = u16(where['hhea'] + 34); k = 1000 / em
    offset = lambda g: u32(where['loca'] + 4 * g) if wide else 2 * u16(where['loca'] + 2 * g)
    # The table of characters: format 4, runs of neighbouring ones.
    start = where['cmap']; table4 = next(at for at in (start + u32(start + 8 + 8 * i) for i in range(u16(start + 2))) if u16(at) == 4); runs = u16(table4 + 6) // 2
    def glyph(ch):
        code = ord(ch)
        for i in range(runs):
            if code <= u16(table4 + 14 + 2 * i):
                first, delta, at = u16(table4 + 16 + 2 * runs + 2 * i), u16(table4 + 16 + 4 * runs + 2 * i), table4 + 16 + 6 * runs + 2 * i; jump = u16(at)
                return 0 if code < first else (code + delta) % 65536 if not jump else (u16(at + jump + 2 * (code - first)) + delta) % 65536
    def outline(g):
        if offset(g) == offset(g + 1): return ''
        at = where['glyf'] + offset(g); lines = i16(at); assert lines > 0, 'put together from other letters'
        ends = [u16(at + 10 + 2 * i) for i in range(lines)]; at += 10 + 2 * lines; at += 2 + u16(at); flags = []
        while len(flags) <= ends[-1]:
            f = data[at]; at += 1; flags.append(f)
            if f & 8: flags += [f] * data[at]; at += 1
        axes = []
        for short, same in ((2, 16), (4, 32)):
            v, out = 0, []
            for f in flags:
                if f & short: v += data[at] if f & same else -data[at]; at += 1
                elif not f & same: v += i16(at); at += 2
                out.append(v)
            axes.append(out)
        points = [(x * k, -y * k, f & 1) for x, y, f in zip(*axes, flags)]; d, first = '', 0
        for end in ends:
            ring = points[first:end + 1]; first = end + 1; full = []
            # Between two points that only pull there is one on the line, in the middle.
            for p, q in zip(ring, ring[1:] + ring[:1]): full.append(p); full += [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1)] * (not p[2] and not q[2])
            turn = next(i for i, p in enumerate(full) if p[2]); full = full[turn:] + full[:turn + 1]; say = lambda p: f'{round(p[0])} {round(p[1])}'; d += 'M' + say(full[0]); i = 1
            while i < len(full):
                if full[i][2]: d += 'L' + say(full[i]); i += 1
                else: d += f'Q{say(full[i])} {say(full[i + 1])}'; i += 2
            d += 'Z'
        return d
    out = {}
    for ch in sorted(set(''.join(texts))): g = glyph(ch); out[ch] = [round(u16(where['hmtx'] + 4 * min(g, long_ones - 1)) * k), outline(g)]
    return out


HEAD = '''// Made by tools/translate_film.py from the film's own drawing code. Change it there.
/* eslint-disable */
'''


def main(out=OUT, plain=False):
    """`plain` is the translation alone, for the check."""
    tree = ast.parse(SOURCE.read_text(encoding='utf-8')); defs, seen = {}, set()
    for n in tree.body:
        if isinstance(n, ast.FunctionDef) and n.name not in PEN: defs[n.name] = n  # the last one of a name counts
    parts = []
    for name, n in defs.items():
        if name in HAND:
            if HAND[name]: parts.append(HAND[name])
        else: parts.append(function(n))
    colours = next(n for n in tree.body if isinstance(n, ast.Assign) and ast.unparse(n.targets[0]) == 'K'); at = tree.body.index(colours)
    palette = {}
    for n in tree.body:
        if isinstance(n, ast.Assign) and isinstance(n.value, ast.Constant) and isinstance(n.value.value, str) and re.fullmatch('[0-9a-f]{6}', n.value.value): palette[n.targets[0].id] = n.value.value
    clocks = {ast.unparse(n.targets[0]): n.value for n in tree.body if isinstance(n, ast.Assign) and isinstance(n.value, ast.Call) and ast.unparse(n.value.func) == 'PchipInterpolator'}
    times = {k: table([[a, *(b if isinstance(b, list) else [b])] for a, b in zip(constant(v.args[0]), constant(v.args[1]))]) for k, v in clocks.items() if k in ('fmap', 'timing')}
    texts = [n.args[3].value for n in ast.walk(tree) if isinstance(n, ast.Call) and ast.unparse(n.func) == 'label' and isinstance(n.args[3], ast.Constant)]
    body = '\n'.join(parts)
    js = HEAD + 'const { sin, cos, exp, atan2, hypot, abs, max, min, floor, pow, PI: pi } = Math, tau = 2 * pi, radians = (d) => d / 180 * pi, degrees = (a) => a * 180 / pi;\n'
    js += 'const ' + ', '.join(f"{k} = '#{v}'" for k, v in palette.items()) + ';\n'
    js += f'export const LETTERS = {json.dumps(letters(texts), separators=(",", ":"), ensure_ascii=False)};\n'
    js += 'export function drawings({ g, back, stretch, rect, full, ell, pol, line, path, label, outline, clip, half, fine, moveTo, lineTo, curveTo, closePath, paint, dice, spline, mod, whole }) {\n'
    js += '  const ' + ', '.join(f'T{i} = spline({t})' for i, t in enumerate(tables)) + ';\n'
    js += '''  let t = 0, F = 0, J = 0, late = 0, looping = false;
  const mix = (a, b, u) => a + (b - a) * u, sat = (x) => min(1, max(0, x)), sm = (x) => { const u = sat(x); return u * u * (3 - 2 * u); }, s = (a, b) => sm((t - a) / (b - a));
  const key = (table) => table(t), pt = (r, a) => [r * cos(a), r * sin(a)], fl = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)], seg = (a, b) => [a[0], a[1], degrees(atan2(a[0] - b[0], b[1] - a[1])), hypot(a[0] - b[0], a[1] - b[1])];
  const pairs = (u) => u.reduce((all, v, i) => { if (i % 2) all[all.length - 1].push(v); else all.push([v]); return all; }, []), copies = (list) => list.map((v) => Array.isArray(v) ? v.slice() : v), byPlace = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const zip = (a, b) => a.map((v, i) => [v, b[i]]);
'''
    js += '  ' + body.replace('\n', '\n  ') + '\n'
    js += f'''  const day = {times['fmap']}, clock = {times['timing']};
  /** The city comes in from the left, behind a torn edge. */
  const wipe = () => {{ const e = (J - 41) / 30 * 1900 - 445; g(); [[-2500, -900], [e + 877, -900], [e + 390, 0], [e + 180, 216], [e + 280, 168], [e - 9, 720], [e - 480, 1620], [-2500, 1620]].forEach(([x, y], i) => i ? lineTo(x, y) : moveTo(x, y)); closePath(); clip(); sky(); back(); }};
  return {{
    /** Goes to a frame, or to anywhere between two. 0 to 311 is the first fall, 312 to 551 the second; `loop` is him falling on the spot, 72 frames long.
     * `behind` is the frame of that loop from which the first fall began: up to frame 72 it is still in his limbs, less and less. */
    at(frame, loop = false, behind = 0) {{ J = frame; late = behind; looping = loop; F = J < 312 ? day(J)[0] : J - 144; t = J >= 72 ? clock(max(0, F))[0] : mix(.89 + .085 * sin(phase() * 3) + .052 * sin(phase() * 7), .54, ramp()); }},
    /** His chest: across, down, size, angle in degrees. */ track, /** From him to the stage. */ local, /** The clock of the story, in its own seconds. */ time: () => t,
    /** Where everything streams out of. */ eye: () => t <= 2.63 ? [640, 423] : [key({table([[2.5, 640], [3.1, 603], [3.6, 727], [4.3, 565], [4.9, 686], [5.32, 667], [5.7, 690], [6.05, 640]])})[0], key({table([[2.5, 423], [3.33, 366], [4, 245], [4.5, 334], [5.3, 326], [5.7, 233], [6, 340]])})[0]],
    sheet: () => F >= 161 && F <= 172, trail, hero, chute, joke, drop, hero_outline, exitportal, impact, scraps,
    /** The sheet in the folder, from frame 312 on: its middle, its angle, its width and its height. The numbers are those of `folder`. */
    page() {{
      const [, , size, r] = track(), a = span(127, 147), b = span(183, 212), [x, y] = local(-41, 20), z = mix(.484 * size, 2.35, a) + span(151, 161) * 4.9 * (1 - span(173, 192)) - b * 2.31;
      const angle = mix(mix(r - 87, -6, a) + b * 108, 0, span(142, 159) * (1 - span(173, 192))), X = mix(x, 640, a) - b * 899 - 188 * sin(a * pi), Y = mix(y, 364, a) - b * 544 + 91 * sin(a * pi);
      return [X - .5 * z * sin(radians(angle)), Y + .5 * z * cos(radians(angle)), angle, 194 * z, 129 * z];
    }},
    /** Everything behind him. */
    behind() {{
      if (F >= 161 && F <= 172) {{ full(W); return; }}
      full('#242424');
      if (J < 72) {{ if (J > 41 && !looping) wipe(); for (const y of [-1080, 0, 1080]) {{ g(0, y); trail(); back(); }} return; }}
      if (t < 2.97) {{ inkworld(); if (t > 2.22) iris(); }}
      if (t > 2.63 && t < 6.14) {{ g(); if (t < 2.97) {{ ell(640, 423, 900 * s(2.63, 2.97) ** 2, 900 * s(2.63, 2.97) ** 2, null); clip(); }} full(N); tunnel(); if (t < 4.48) orbs(false); stairs(false); back(); }}
      exitportal(); impact(); scraps();
    }},
    /** What pops up around him. */
    props() {{ if (F >= 161 && F <= 172) return; if (J >= 72) {{ easter(); extras(whole(F)); }} }},
    figure() {{ if (F >= 161 && F <= 172) return; if (J >= 72) chute(); hero_outline(); if (J >= 72) drop(); }},
    /** What passes in front of him. */
    front() {{ if (F >= 161 && F <= 172) return; if (J >= 72) {{ if (t > 2.97 && t < 4.48) orbs(true); stairs(true); }} folder(); joke(); }}
  }};
}}
'''
    if not plain:
        for name in PINK:
            a = js.index(f'  function {name}('); b = js.index('\n', a); js = js[:a] + re.sub(r'(?<![A-Za-z"])E(?![A-Za-z"(])', 'P', js[a:b]) + js[b:]
        for change in CHANGES:
            assert js.count(change[0]) == 1, change[0]
            if len(change) == 2: js = js.replace(*change); continue
            a = js.index(change[0]); b = js.index(change[1], a); js = js[:a] + change[2] + js[b:]
    # The tables of the last lines were added while they were written.
    js = re.sub(r'  const T0 = .*?;\n', '  const ' + ', '.join(f'T{i} = spline({t})' for i, t in enumerate(tables)) + ';\n', js, count=1, flags=re.S)
    out.write_text(js, encoding='utf-8'); print(out, len(js) // 1000, 'KB', len(tables), 'tables', len(defs), 'functions')


if __name__ == '__main__': main()
