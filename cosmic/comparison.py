import os
from PIL import Image
from pathlib import Path
sheet=Image.new("RGB",(1536,1062))
for i,(num,n) in enumerate([('76','honeycore'),('79','prism-reef'),('78','sunset-port')]):
 a=next(Path('../.codex-attachments').glob('*/*/*'+num+'.png'))
 b=Path(('artifacts/v3/' if os.getenv('LIVE') else 'artifacts/')+n+'.png')
 if not b.exists():continue
 for x,fn in enumerate([a,b]):
  with Image.open(fn) as img:sheet.paste(img.resize((768,354),Image.Resampling.LANCZOS),(x*768,i*354))
sheet.save(('artifacts/v3/' if os.getenv('LIVE') else 'artifacts/')+'compare.png')
