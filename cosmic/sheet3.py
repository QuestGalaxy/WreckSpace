from PIL import Image
import sys
imgs=sys.argv[1:] or ['dev0','dev-130','dev-265','dev-398']
out=Image.new('RGB',(1440,333*((len(imgs)+1)//2)))
for i,n in enumerate(imgs):
 im=Image.open('artifacts/'+n+'.png');im.thumbnail((720,333));out.paste(im,(i%2*720,i//2*333))
out.save('artifacts/v3/sheet.png')
