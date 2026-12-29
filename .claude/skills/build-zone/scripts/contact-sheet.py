# Contact sheet of reference photos: python3 contact-sheet.py <folder> '<pattern>' <out.jpg> [columns]   (needs Pillow)
import sys,glob,re
from PIL import Image,ImageDraw,ImageOps
d,pat,out=sys.argv[1:4]; cols=int(sys.argv[4]) if len(sys.argv)>4 else 4
fs=sorted(glob.glob(f'{d}/{pat}'),key=lambda f:(re.sub(r'\d+\.jpg$','',f),int(re.search(r'(\d+)\.jpg$',f)[1])))
W,H=460,400; rows=-(-len(fs)//cols); S=Image.new('RGB',(W*cols,H*rows),'#222'); D=ImageDraw.Draw(S)
for n,f in enumerate(fs):
    try: im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    except Exception as e: print('bad',f,e); continue
    im.thumbnail((W-6,H-6)); x,y=n%cols*W,n//cols*H; S.paste(im,(x+3,y+3)); D.text((x+8,y+8),f.split('/')[-1],fill='red')
S.save(out,quality=88)
