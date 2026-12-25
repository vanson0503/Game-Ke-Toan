# Cozy Iso Office: Free Work and Meeting Room Set 1.1.1

A free set from Cozy Iso Office by Ternkiln Studio: the 21 objects (46 sprites) that build the two
preview rooms, a work and meeting room and a manager's office, in 2:1 isometric pixel art. Floors, walls with a window
and a door, furniture, a rug and the small things on the desk; each sprite and its placement data are the same as in
the full pack.

## What is in this set

- 21 objects, 46 transparent PNG sprites (file names as in the full pack; `pack.json` without the atlas fields, see below)
  - 6 furniture pieces in four views each (`sw`, `se`, `ne`, `nw`): straight office desk, mesh task chair, open shelf with binders, lateral filing cabinet, small round meeting table, visitor chair
  - 5 props in one view (`sw`): desktop computer with monitor, small desk plant in a square pot, stack of paper, large plant in a planter box, coffee mug and thermos
  - 7 room kit pieces (11 sprites): office white wall with window, office white wall, office white wall with door, light oak laminate floor, blue carpet tile floor, wall corner cap, wall end
  - 1 rug in views `sw` and `se`: office rug 2x3 tiles, warm grey, plain border
  - 2 wall decor pieces in views `sw` and `se`: wall clock, framed landscape picture
- `pack.json`: the full pack's entries for these objects (size in cm, and per view file, size, anchor and footprint
  sides). The `atlas` and `atlas_rect` fields are left out, because the atlases are part of the full pack.
- `examples/place.py`: the pack's placement example (Python 3 + Pillow). From the set folder run
  `python3 examples/place.py out.png`. It builds a small room from the oak floor and the white walls and writes
  `place_demo.png` (or the given file).
- `previews/`: the two rooms built from this set only (work and meeting room, manager's office), shown at 3x.

## Tile, size and anchor

- Floor tile: **80 x 40 px** (2:1 isometric diamond), one tile = 1 metre.
- Each sprite has an anchor `(anchor_x, anchor_y)` in its own pixel coordinates: the floor corner of the object's
  footprint nearest the viewer. Draw the sprite at `corner_x - anchor_x`, `corner_y - anchor_y`.
- For 10 sprites of round, legged or footed objects (mesh task chair, office rug 2x3 tiles, warm grey, plain border and small round meeting table) the footprint corner
  lies below the drawn pixels, so `anchor_y` is larger than the sprite height minus one. The same formula still applies.
- Room kit sprites: in 10 of 11 of them `anchor_y` equals the sprite height `h`, one row below the last
  pixel row. The exception is the wall corner cap, whose `anchor_y` is larger than `h`: it is a small cap that sits on
  top of the walls, away from its floor point.
- `footprint_cm: [left, right]` says how many centimetres of the footprint run along the floor edge to the left and
  to the right of the anchor. Read it rather than assuming which side is the width. The coffee mug and thermos, desktop computer with monitor and stack of paper
  are drawn a quarter turn from the view-name rule: in their `sw` sprite the width runs to the right of the anchor.
- Props on the desk and on the round table are drawn 31 px above the floor point (the top of the 75 cm desk and
  table); this height is not in `pack.json`.
- Depth sorting: sort by that corner's screen y (lower on screen = drawn later). Draw the walls first, then the floor
  tiles, then the rug, then furniture back to front.
- Walls: one wall piece is one tile long and 15 cm thick. The `sw` view is a wall along the far edge `v = 0` of a
  floor, facing lower left; the `se` view is a wall along `u = 0`, facing lower right. Place the `sw` piece of tile
  `i` with its footprint starting at `(i, -0.15)` and the `se` piece of tile `j` at `(-0.15, j)`.
- `office-wall-corner-cap` fills the top where the two back walls meet (footprint starts at `(-0.15, -0.15)`);
  `office-wall-end` closes the open end of a wall run (`sw` view at `(n_u, -0.15)`, `se` view at `(-0.15, n_v)`).
  `examples/place.py` does this.
- Wall decor (wall clock, framed landscape picture; views `sw` and `se`): each one is drawn for one wall piece: put its anchor
  on the anchor of the plain wall piece of the same view and draw it after all back walls. Its anchor and
  `footprint_cm` are the wall piece's, so the anchor can lie outside the sprite; `size_cm` is the item itself.
- The open shelf with binders, small round meeting table, straight office desk and visitor chair are left-right symmetric, so their two front views are near mirror images of each
  other, and so are their two back views.
- Godot 4: set the default texture filter to Nearest; for a `Sprite2D` turn off `centered` and set
  `offset = Vector2(-anchor_x, -anchor_y)`, so the node's position is the floor corner.
- Sprites are 1:1 pixel art. Scale by whole numbers (2x, 3x) with nearest-neighbour filtering.

## Want the whole office?

The full Cozy Iso Office pack has 98 objects and 232 sprites: 25 furniture
pieces in four views, 26 props, a room kit of 16 pieces (4 floors, walls in 3 paints with
windows and doors, a glass partition wall, corner cap and wall end) and 31 more pieces: 3 modular
counters, 7 partition modules (fabric and glass), 4 rugs, a half wall kit of 8 pieces and 9 wall
decor pieces. That is a reception desk, a sofa and an armchair for the waiting area, an executive chair, lockers, a
printer, a server rack, a whiteboard, a water cooler and more, across 13 categories. It also has 13 category
atlases with JSON frame data, a ready Godot 4 project, a Tiled tileset and map, and notes for Unity.

Full pack: https://cansll.itch.io/ternkiln-cozy-iso-office

## Support

Bug reports and questions: ternkilnstudio@gmail.com

## License

See `LICENSE.txt`.
