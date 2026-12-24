# London Race sources

## Geography

- © OpenStreetMap contributors. Greater London extract from [Geofabrik](https://download.geofabrik.de/europe/united-kingdom/england/greater-london.html) under the [Open Database Licence 1.0](https://www.openstreetmap.org/copyright).
- Contains Environment Agency data © Environment Agency and/or database right. [Ground model, 1 m](https://environment.data.gov.uk/spatialdata/lidar-composite-digital-terrain-model-dtm-1m/wcs?service=WCS&request=GetCapabilities) and [last return surface model, 1 m](https://environment.data.gov.uk/spatialdata/lidar-composite-digital-surface-model-last-return-dsm-1m/wcs?service=WCS&request=GetCapabilities) under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

The local manifest `data/raw/sources.json` stores the query URL, download date, licence, size and checksum per file.

## Art and audio sources

Poly Haven releases its assets under [CC0](https://polyhaven.com/license). These source assets are stored in `assets/`.

- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) by Greg Zaal and Jarod Guest, 4K HDR.
- [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel, 2K colour, normal and roughness.
- [Pavement 02](https://polyhaven.com/a/pavement_02) by Charlotte Baglioni and Dario Barresi, 2K colour, normal and roughness.
- [Brown Brick 02](https://polyhaven.com/a/brown_brick_02) by Rob Tuytel, 2K colour, normal and roughness.
- [Tree Small 02](https://polyhaven.com/a/tree_small_02) by Rico Cilliers, 1K textures and meshopt-compressed geometry.

Four interface sounds from [Interface Sounds 1.0](https://opengameart.org/content/interface-sounds) by Kenney, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The original licence is in `assets/interface/License.txt`.

## Comparison photos

Use the photos only to compare the scene with London. Keep photos and real logos out of game assets. [Mustafa's source list](references/SOURCES.md) covers the first 102 images. Each additional source list records its authors, Commons pages and individual licences.

- [Westminster Abbey](references/westminster-abbey/SOURCES.md)
- [London Eye](references/london-eye/SOURCES.md)
- [Trafalgar Square](references/trafalgar-square/SOURCES.md)
- [Piccadilly Circus](references/piccadilly-circus/SOURCES.md)
- [Tate Modern](references/tate-modern/SOURCES.md)
- [Millennium Bridge](references/millennium-bridge/SOURCES.md)
- [The Shard](references/the-shard/SOURCES.md)
- [Tower of London](references/tower-of-london/SOURCES.md)
- [Hyde Park](references/hyde-park/SOURCES.md)
- [St James's Park](references/st-jamess-park/SOURCES.md)

## Additional art acquired 23 December 2026

Checked the suppliers’ CC0 declarations for all 53 source assets. The tables give source bytes before conversion. The 159 original files total **563,388,061 bytes**. The ignored folder `assets/ten/` holds the originals and `assets.jsonl` with the source page, exact file URL, resolved URL, local name, licence and measured size of each download.

### Surface maps

Poly Haven [CC0](https://polyhaven.com/license) sets use the 1K JPEG diffuse, OpenGL normal and roughness maps. Store them as `textures/<asset id>/{Diffuse,nor_gl,Rough}.jpg`. For ambientCG [CC0 1.0](https://docs.ambientcg.com/license/) use `textures/<asset id>_1K-JPG.zip`. The converter reads only the named JPEG maps from those archives, including leaf opacity.

Run `.venv/Scripts/python.exe pipeline/art_sources.py` with the local source files to build `public/materials/`. Stone Tile Wall supplies the Portland-style ashlar. Metal032 supplies the base for a rolled lead finish. The seams and granite kerb joints are procedural. The slate roughness follows the tile colour because the source roughness was uniform.

| Game material | Source | Artist / supplier | Source bytes | Repeat (m) |
|---|---|---|---:|---:|
| `brick` | [Factory Brick](https://polyhaven.com/a/factory_brick) | Rob Tuytel | 3,017,970 | 1.2 |
| `redbrick` | [Red Brick](https://polyhaven.com/a/red_brick) | Rob Tuytel | 1,996,696 | 1.5 |
| `yellowbrick` | [Yellow Brick](https://polyhaven.com/a/yellow_brick) | Rob Tuytel | 3,130,866 | 1.95 |
| `stone` | [Stone Tile Wall](https://polyhaven.com/a/stone_tile_wall) | Charlotte Baglioni | 1,456,744 | 3 |
| `sandstone` | [White Sandstone Blocks 02](https://polyhaven.com/a/white_sandstone_blocks_02) | Rob Tuytel | 2,372,328 | 2 |
| `limestone` | [Tiles143](https://ambientcg.com/view?id=Tiles143) | ambientCG | 5,102,319 | 2.4 |
| `stucco` | [White Stucco](https://polyhaven.com/a/white_stucco) | Amal Kumar | 1,837,449 | 2 |
| `concrete` | [Concrete Slab Wall](https://polyhaven.com/a/concrete_slab_wall) | Dimitrios Savva | 1,622,948 | 2.3 |
| `slate` | [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) | Rob Tuytel | 1,455,781 | 3 |
| `lead` | [Metal032](https://ambientcg.com/view?id=Metal032) | ambientCG | 3,650,556 | 2.4 |
| `metal` | [Metal009](https://ambientcg.com/view?id=Metal009) | ambientCG | 4,767,000 | 1 |
| `asphalt` | [Clean Asphalt](https://polyhaven.com/a/clean_asphalt) | Dimitrios Savva | 2,115,624 | 2.1 |
| `patch` | [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Jenelle van Heerden, Sergej Majboroda | 2,349,586 | 4.04 |
| `paving` | [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) | Charlotte Baglioni | 2,586,341 | 3.6 |
| `flags` | [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) | Charlotte Baglioni | 2,807,099 | 2.7 |
| `kerb` | [Granite005B](https://ambientcg.com/view?id=Granite005B) | ambientCG | 8,399,765 | 0.915 |
| `grass` | [Grass004](https://ambientcg.com/view?id=Grass004) | ambientCG | 11,003,149 | 2 |
| `bark` | [Bark Platanus](https://polyhaven.com/a/bark_platanus) | Dimitrios Savva | 2,579,476 | 1.5 |
| `leaf` | [Leaf001](https://ambientcg.com/view?id=Leaf001) | ambientCG | 5,098,282 | 0.16 |
| `fern` | [Leaf003](https://ambientcg.com/view?id=Leaf003) | ambientCG | 5,808,509 | 0.16 |

### Tree, shrub and street model sources

Poly Haven [CC0](https://polyhaven.com/license). Each source folder `models/<asset id>/` contains the 1K glTF, its mesh buffer and texture dependencies. The raw models stay outside the public build.

| Model | Artists | Source bytes |
|---|---|---:|
| [Street Lamp 01](https://polyhaven.com/a/street_lamp_01) | Josh Dean | 2,166,163 |
| [Street Lamp 02](https://polyhaven.com/a/street_lamp_02) | Josh Dean | 1,870,246 |
| [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench) | Kirill Sannikov | 1,989,639 |
| [Metal Trash Can](https://polyhaven.com/a/metal_trash_can) | GurJas Studios | 4,994,983 |
| [Modular Street Seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow | 7,617,972 |
| [Concrete Road Barrier 02](https://polyhaven.com/a/concrete_road_barrier_02) | Amal Kumar | 2,928,100 |
| [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers | 1,628,793 |
| [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel, Rico Cilliers | 66,337,268 |
| [Island Tree 02](https://polyhaven.com/a/island_tree_02) | Rob Tuytel, Rico Cilliers | 46,172,406 |
| [Island Tree 03](https://polyhaven.com/a/island_tree_03) | Rob Tuytel, Rico Cilliers | 84,885,466 |
| [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | Rob Tuytel, Rico Cilliers | 214,609,299 |

### People and motion

Quaternius marks each pack CC0 on its linked page. The character files come from the packs’ public download buttons. Save the individual glTFs in `modular/` with an `M_` or `F_` filename prefix. The converter combines the head, body, legs and feet into one skinned mesh with adjusted colours and smoothed normals. The earlier `people/` candidates have exaggerated proportions and remain local.

Quaternius supplied the neutral idle, walk, run, interact and wave clips. The project adds jump, sit, stand and pedalling clips using the same skeleton. See [the converter](pipeline/art_sources.py) for seat, crank and handlebar positions.

| CC0 source pack | Character file | Game model | Source bytes |
|---|---|---|---:|
| [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | [Casual.gltf](https://drive.usercontent.google.com/uc?id=18b3WwlrwrFYWAM7BcnjWeIxKJyxAQiGh&export=download) | `casual-f.glb` | 3,131,788 |
| [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | [Formal.gltf](https://drive.usercontent.google.com/uc?id=1iayBzVv_zLjuPtaNPouw_auwKlQLLmes&export=download) | `formal.glb` | 3,082,953 |
| [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | [Punk.gltf](https://drive.usercontent.google.com/uc?id=1ITb_iFiroAsmjQI38z_p6nNXinwliVLA&export=download) | `punk-f.glb` | 3,063,914 |
| [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | [Suit.gltf](https://drive.usercontent.google.com/uc?id=1GjWtofxjmPku25cXJxHrzLLeUbXw7A_s&export=download) | `suit-f.glb` | 3,142,156 |
| [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | [Worker.gltf](https://drive.usercontent.google.com/uc?id=1iwF_fqDErPH9uyol6NmS-MnzGgsZ5ejV&export=download) | `worker-f.glb` | 3,095,030 |
| [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html) | [Casual_2.gltf](https://drive.usercontent.google.com/uc?id=1Jn7kULNmrtqP8BUUL19h8MhbdOnwPFhv&export=download) | `casual.glb` | 3,058,092 |
| [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html) | [Casual_Hoodie.gltf](https://drive.usercontent.google.com/uc?id=1em1So1xwwQNfHJYMvzKcXkZllvtxpKP5&export=download) | `hoodie.glb` | 3,104,001 |
| [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html) | [Punk.gltf](https://drive.usercontent.google.com/uc?id=1yHWu5ezXq4dYBcn4sWiNd16YN9fMtXo0&export=download) | `punk.glb` | 3,003,321 |
| [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html) | [Suit.gltf](https://drive.usercontent.google.com/uc?id=1NhXHnGU0zK9hBrT5FoZp8nTz_EmvTPg5&export=download) | `suit.glb` | 3,315,342 |
| [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html) | [Worker.gltf](https://drive.usercontent.google.com/uc?id=14d8n7IDnnlnGt_uiATnNg3uvi_4dyd9V&export=download) | `worker.glb` | 2,967,023 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual2_Female.gltf](https://drive.usercontent.google.com/uc?id=1ou-CadwWpR_ita6L96e169IrVUFCqWBN&export=download) | Unused | 2,067,565 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual2_Male.gltf](https://drive.usercontent.google.com/uc?id=1L2h3GVVJxa-_8sHnqOL-g4n7fQlD-Fdm&export=download) | Unused | 1,822,291 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual3_Female.gltf](https://drive.usercontent.google.com/uc?id=1fjKYtYFGqBsfgCwRxRc3Zp4blfxXFSRu&export=download) | Unused | 2,179,187 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual3_Male.gltf](https://drive.usercontent.google.com/uc?id=1lu0NtOCZ8KAM3R9HU1spzWzqdK-_Fn-H&export=download) | Unused | 1,936,073 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual_Female.gltf](https://drive.usercontent.google.com/uc?id=1E79ks2jbMt5iIrI8Ag9lRgA0VRnfU4pk&export=download) | Unused | 2,058,883 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Casual_Male.gltf](https://drive.usercontent.google.com/uc?id=1rrj82IYNaSWj5ySxR6fW9oojyHFiW7_r&export=download) | Unused | 2,048,792 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [OldClassy_Female.gltf](https://drive.usercontent.google.com/uc?id=1xr7_81_CCdXpMy17wXOoLqQEefzOjSzZ&export=download) | Unused | 2,103,966 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [OldClassy_Male.gltf](https://drive.usercontent.google.com/uc?id=1a1o9LoZDE6mjVz1JtDg9lV5qulfxALzy&export=download) | Unused | 1,992,147 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Suit_Female.gltf](https://drive.usercontent.google.com/uc?id=1f0AZRaRmoxdn64Khz6of_6wLHBzMc8AE&export=download) | Unused | 2,076,878 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Suit_Male.gltf](https://drive.usercontent.google.com/uc?id=1MVJZ8EtcdxpTq5FQ591rWrD1RG0uSQGl&export=download) | Unused | 1,987,422 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Worker_Female.gltf](https://drive.usercontent.google.com/uc?id=1rnm-vJlpnt0QFKOzwbV1-wUQKaFxJ-1T&export=download) | Unused | 2,020,830 |
| [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter.html) | [Worker_Male.gltf](https://drive.usercontent.google.com/uc?id=10TWw1W-6aa4KmwKbQYewSG4-m67_4nof&export=download) | Unused | 1,771,584 |

## London Race opening artwork and race effects

Original Westminster title illustration created with OpenAI ImageGen for London Race. The event photographs are captures from the game in Chrome, including the London data and artwork credited above. The launch illustration is separate from gameplay.

Original non-musical sound effects created with OpenAI Sound for this project. The eight recordings under public/art/fx-*.wav cover idle, V8, V12, electric motor, impact, boost, skid and tyre spray. The clips are trimmed, looped where applicable and mixed by the game.
