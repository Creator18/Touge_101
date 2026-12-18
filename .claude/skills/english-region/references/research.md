# Research notes: the English realm

Why each number in `design/zones/england.md` is what it is, and where it came from.

## Georgian terraces and crescents

- Royal Crescent, Bath (John Wood the Younger, 1767–74): 30 houses in a sweeping crescent;
  listing describes "three storeys with attics and basement to front", three-window range
  per house, 6/9 sashes on the first floor and 6/6 on others; giant Ionic columns over a
  rusticated ground floor; balustraded parapet. Sources:
  [Wikipedia: Royal Crescent](https://www.wikipedia.org/wiki/Royal_Crescent),
  [Historic England list entry 1394736](https://historicengland.org.uk/listing/the-list/list-entry/1394736).
- Proportions were rule-based (Robert Morris's cube-based ratios; square-based window
  openings), so storeys shrink upward: piano nobile tallest, attic smallest.
  [UWE house ages](https://fet.uwe.ac.uk/conweb/house_ages/flypast/section2.htm).
  → storeys 3.6 / 3.6 / 3.0 / 2.6; window heights 1.9 / 1.9 / 1.5 / 1.1.
- Conservation guidance on Georgian and Victorian terraces:
  [Historic England HEAG277](https://cms.historicengland.org.uk/images-books/publications/conserving-georgian-victorian-terraced-housing/heag277-conserving-georgian-and-victorian-terraced-housing).

## Victorian terraces

- Frontages vary terrace to terrace (byelaw terraces after the Public Health Act 1875);
  grander London terraces 24–28 ft (7.3–8.5 m), two-bay fronts ≤ 22 ft.
  [british-history.ac.uk](https://www.british-history.ac.uk/node/40149),
  [Byelaw terraced house](https://en.wikipedia.com/wiki/Byelaw_terraced_house),
  [Terraced houses in the UK](https://Www.wikipedia.org/wiki/Terraced_houses_in_the_United_Kingdom).
- Bay windows: ground-floor bays from the 1850s–60s, two-storey bays later in the century
  ([UWE](https://fet.uwe.ac.uk/conweb/house_ages/flypast/print.htm)).
  → Victorian house 4.6–5.5 m wide, bay 2.4 m, a share with two-storey bays.

## The Tor and the fells

- Glastonbury Tor: ~158 m high, ~145 m prominence; the roofless St Michael's Tower,
  three storeys, Grade I. [themountainguide](https://www.themountainguide.co.uk/england/glastonbury-tor.htm),
  [peakvisor](https://peakvisor.com/peak/glastonbury-tor.html). In game: an unnamed tor,
  scaled ×1.6 so it reads 4–6 km away; tower kept ~1/12 of the hill's height.
- Lake District fells: Scafell Pike 978 m; Birketts are all Lake District hills over 1,000 ft
  (305 m). [Scafell Pike](https://en.wikipedia.com/wiki/Scafell_Pike),
  [Birketts](https://Www.Wikipedia.org/wiki/Birkett_(hill)),
  [Mountains and hills of England](https://www.Wikipedia.com/wiki/Mountains_and_hills_of_England).
  → skyline 300–950 m, rounded, crags at the tops (Langdale photo).

## Walls, cottages, promenades

- Dry stone walls: basal width up to 800 mm+, below the toppers 600 mm+ (Westmorland Dales
  survey); throughstones at ~2 ft. [Asby survey](https://issuu.com/friendsofthelakedistrictpublic/docs/summary_report_),
  [North York Moors spec](https://www.northyorkmoors.org.uk/__data/assets/pdf_file/0035/509696/SPECIFICATIONS-Drystone-walling.pdf).
  → 1.3 m high, 0.75 base, 0.5 top, coping on edge.
- Cottage roofs: over 45° is steep; thatch needs 45–50°; steep pitch is "an essential
  ingredient of cottage style". [homebuilding roof pitch](https://www.homebuilding.co.uk/advice/roof-pitch),
  [Cotswold stone slate guidance](https://www.cotswold.gov.uk/media/hojnam3m/cotswold-stone-slate-roofing-technical-guidance-2000.pdf).
  → 52° stone-slate roofs.
- Seafronts: Brighton's 1880s cast-iron railings, fluted lamp standards with lanterns;
  Southsea's tall round cast-iron columns on fluted pedestals.
  [Historic England 1381647](https://historicengland.org.uk/listing/the-list/list-entry/1381647),
  [King's Esplanade railings](https://design.brighton-hove.gov.uk/planning/heritage/local-list-heritage-assets-directory/kings-esplanade-seafront-railings-hove-street-brighton-boundary-hove),
  [Madeira Drive](https://www.victorianweb.org/art/architecture/iron/4.html).
  → green standards every 1.8 m, two rails, 1.1 m; lamp columns 4.8 m.

## Related skills looked at

No catalogue skill covers British architecture or procedural towns (claude.ai skill search:
none). Reused in-repo: **build-zone** (site planner, audit, reference workflow), **optimize**
(budgets), **car-physics** (untouched: barriers are `limit()` lines).
