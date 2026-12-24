"""把霞鶩文楷 TC 縮成只含本站用到的字，存進 docs/fonts。
用法：python3 tools/fonts.py <放 LXGWWenKaiTC-Regular.ttf 與 -Bold.ttf 的資料夾>
字型來源：https://github.com/google/fonts/tree/main/ofl/lxgwwenkaitc （SIL OFL 1.1）
需要：pip install fonttools brotli
"""
import pathlib, sys
from fontTools import subset

root = pathlib.Path(__file__).resolve().parent.parent / 'docs'
chars = {chr(c) for c in range(32, 127)}
for f in root.rglob('*'):
    if f.suffix in ('.js', '.html', '.json'):
        chars |= {c for c in f.read_text('utf-8') if ord(c) > 126}
for weight in ('Regular', 'Bold'):
    opt = subset.Options(flavor='woff2', layout_features=['*'], notdef_outline=True)
    font = subset.load_font(str(pathlib.Path(sys.argv[1]) / f'LXGWWenKaiTC-{weight}.ttf'), opt)
    s = subset.Subsetter(opt)
    s.populate(text=''.join(chars))
    s.subset(font)
    out = root / 'fonts' / f'wenkai-{weight.lower()}.woff2'
    subset.save_font(font, str(out), opt)
    print(out.name, len(chars), 'chars', out.stat().st_size // 1024, 'KB')
