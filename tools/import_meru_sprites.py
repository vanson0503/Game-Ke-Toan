"""Import the purchased/free Basic pack into this game. Requires Pillow.

Usage: python tools/import_meru_sprites.py path/to/OfficeCharacters_Basic_v1.0.1.zip
"""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
import argparse
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CAST = {
    "minh": ("Sam","b"), "linh": ("Clara","a"), "ha": ("Jade","c"),
    "son": ("Theo","a"), "an": ("Otto","b"), "nam": ("Victor","a"),
    "mai": ("Maya","b"), "bao": ("Hugo","c"), "duc": ("Leo","a"),
    "lan": ("Rosa","a"), "vy": ("Nina","b"), "nhi": ("Lia","c"),
}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("archive",type=Path)
    args=parser.parse_args()
    target=ROOT/"assets"/"office-characters"
    target.mkdir(parents=True,exist_ok=True)
    manifest={}
    with ZipFile(args.archive) as z:
        root="OfficeCharacters_Basic_v1.0/"
        (target/"MERU-LICENSE.txt").write_bytes(z.read(root+"LICENSE.txt"))
        for key,(name,palette) in CAST.items():
            prefix=root+f"characters/{name}/{palette}/"
            character=json.loads(z.read(prefix+"character.json"))
            folder=target/key
            folder.mkdir(exist_ok=True)
            clips={}
            for action in ("idle","walk","drinking","waving"):
                clip=character["default_clips"].get(action,action)
                data=z.read(prefix+f"1x/{clip}.png")
                metadata=json.loads(z.read(prefix+f"1x/{clip}.json"))
                image=Image.open(BytesIO(data)).convert("RGBA")
                w,h=character["frame"]["w"],character["frame"]["h"]
                spec=character["animations"][clip]
                assert image.size==(w*spec["frames"],h*len(character["rows"]))
                # Validate the source atlas before relying on its regular grid.
                assert all(f["frame"]["w"]==w and f["frame"]["h"]==h for f in metadata["frames"])
                file=folder/(action+".png")
                file.write_bytes(data)
                clips[action]={"src":file.relative_to(ROOT).as_posix(),"frames":spec["frames"],"fps":spec["fps"]}
                if action=="idle":
                    portrait=image.crop((0,26,w,110))
                    portrait.save(folder/"portrait.png")
            manifest[key]={"sourceName":name,"palette":palette,"frame":character["frame"],
                "rows":character["rows"],"anchor":{"x":42,"y":104},"scale":1.15,
                "portrait":(folder/"portrait.png").relative_to(ROOT).as_posix(),"clips":clips}
    (ROOT/"config"/"office-sprites.json").write_text(
        json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Imported Meru Stack sprites for",len(manifest),"characters")

if __name__=="__main__":
    main()
