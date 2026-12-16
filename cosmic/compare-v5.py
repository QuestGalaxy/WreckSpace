from pathlib import Path
from PIL import Image
root=Path("artifacts/v5")
old=next(Path('../.codex-attachments').glob('*/*/*76.png'))
out=Image.new("RGB",(1080,990))
for i,source in enumerate([old,root/"base.png",root/"hit1790.png"]):
 with Image.open(source) as im:
  out.paste(im.resize((720,330), Image.Resampling.LANCZOS),(0,i*330))
for j,n in enumerate(["ready","draft","hit670","hit1180","hit2170","after"]):
 with Image.open(root/(n+".png")) as im:
  out.paste(im.resize((360,165),Image.Resampling.LANCZOS),(720,j*165))
out.save(root/"compare.png")
