# python3 apply_tune.py <ease>  把 balance/stage_tune_final.json（校准值）乘以整体系数后写进 content.js / tower.js
import re, json, sys
from pathlib import Path
ease=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
t=json.load(open('balance/stage_tune_final.json'))
tbl={int(k):[v[0],round(v[1]*ease,2)] for k,v in t.items() if v[0] or v[1]!=1}
line="const STAGE_TUNE = {"+", ".join(f"{k}: [{v[0]}, {v[1]}]" for k,v in sorted(tbl.items()))+"};"
p=Path('src/modules/content.js'); s=p.read_text()
s,n=re.subn(r"const STAGE_TUNE = \{.*?\};",line,s,count=1,flags=re.S); assert n==1; p.write_text(s)
tw=json.load(open('balance/tower_tune_final.json'))
tw=[round(x*ease,2) for x in tw]
p=Path('src/modules/tower.js'); s=p.read_text()
s,n=re.subn(r"const TOWER_TUNE = \[.*?\];","const TOWER_TUNE = "+json.dumps(tw)+";",s,count=1); assert n==1; p.write_text(s)
print('applied ease',ease)
