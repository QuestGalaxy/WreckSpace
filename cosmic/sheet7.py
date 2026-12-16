from PIL import Image
import sys
imgs=sys.argv[1:] or ['dev0','dev-130','dev-265','dev-398']
out=Image.new('RGB',(1200,277*((len(imgs)+1)//2)))
for i,n in enumerate(imgs):
 im=Image.open('artifacts/'+n+'.png');im.thumbnail((600,277));out.paste(im,(i%2*600,i//2*277))
out.save('artifacts/v7/prime/sheet.png')
