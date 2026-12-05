from pathlib import Path
from PIL import Image, ImageChops
import json,sys
folder=Path(__file__).resolve().parent;prefix='live' if '--live' in sys.argv else 'candidate';results=[]
for kind in ['module','library']:
 for width in [1440,390,320]:
  before=Image.open(folder/f'{prefix}-{kind}-{width}-video.png').convert('RGB');after=Image.open(folder/f'{prefix}-{kind}-{width}-hidden.png').convert('RGB');diff=ImageChops.difference(before,after)
  bands=[]
  for start,end in [(240,490),(490,740),(740,990)]:
   pixels=[diff.getpixel((x,y)) for y in range(start,end,3) for x in range(0,width,3)];visible=sum(max(p)>4 for p in pixels)/len(pixels)
   assert visible>.015,(kind,width,start,visible)
   bands.append({'verticalRegion':[start,end],'visibleVideoPercentage':round(visible*100,1)})
  results.append({'kind':kind,'width':width,'passed':True,'videoVisibleAcrossPage':bands})
(folder/f'{prefix}-pixels.json').write_text(json.dumps(results,indent=2)+'\n');print(json.dumps({'passed':True,'viewports':len(results),'regions':18}))
