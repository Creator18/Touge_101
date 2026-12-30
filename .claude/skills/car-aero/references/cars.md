# Per-car aero figures and sources

These are the figures in specs.js `AERO`: `[cd, length m, clA m², front share, ride-height
gain 1/m]`. clA is positive for downforce and negative for lift.

Status codes:
- **P**: published (manufacturer, magazine wind-tunnel test, or chief engineer).
- **P?**: second-hand (forum or fan site quoting a test).
- **E**: estimated, with the reasoning given.

Frontal area is **measured off the model** (aero-lab `shape`), not taken from this table.
Collected 2026-12-17.

| id (real car) | cd | clA | front | Source / reasoning | Status |
|---|---|---|---|---|---|
| toyota-gt86 (drawn as BRZ, ARS GT kit) | 0.37 | 1.1 | 0.36 | GT wing and front lip, no big splitter: scaled down from the GR86 wide kit (~170 kg @ 180 km/h, wing-heavy). Stock GT86: Cd 0.27 ([WP list](https://en.wikipedia.org/wiki/List_of_automobile_drag_coefficients)), lift −0.2 nose first | E (stock Cd P) |
| ferrari-daytona-sp3 | 0.49 | 1.22 | 0.4 | 230 kg @ 200 km/h, no active aero ([WhichCar](https://www.whichcar.com.au/news/first-look-ferrari-daytona-sp3)). Cd back-solved from 340 km/h | DF P, Cd E |
| alpine-a110 (1963 Berlinette) | 0.34 | −0.25 | 0.65 | Nothing published for the classic; a 1960s fastback lifts, nose first | E |
| mazda-rx7 (FD3S) | 0.29 | −0.43 | 0.67 | Mazda: CLf +0.16, CLr +0.08 (lift) on about 1.79 m² ([Autospeed](https://autospeed.com.au/cms/a_108677/article)) | P |
| lotus-elise (S2) | 0.41 | 0.05 | 0.5 | Lotus sheet: ~5 kg front / 5 kg rear @ 160 km/h, sign unclear; evo: Elise S +5 kg @ 100 mph | P |
| porsche-cayman (981 S) | 0.30 | −0.26 | 0.61 | Cd: Porsche 2014 sheet. Lift: Sport Auto 987 Cayman S −30 / −19 kg @ 200 km/h | P (lift is the 987's) |
| nissan-idx (2013 concept) | 0.40 | −0.35 | 0.6 | Boxy 510-style coupe; len 0 (model's own size) | E |
| ferrari-f599 (599 GTB) | 0.336 | 0.37 | 0.4 | Ferrari: Cd 0.336, +70 kg @ 200, +160 kg @ 300; 50 kg from the buttresses (rear), so split E | P |
| corvette-stingray / corvette-c7 (C7 Z51) | 0.33 | −0.06 | 0.6 | Tadge Juechter: Stingray CL +0.20, Z51 +0.03 (lift) ([Ask Tadge](https://www.corvetteforum.com/forums/ask-tadge/3811238-answered-what-are-the-aerodynamic-properties-of-the-various-c7-models.html)); Z51 Cd up to 0.35 | P |
| porsche-panamera (971) | 0.29 | −0.05 | 0.6 | Cd: Porsche 2018 tech info; active spoiler, lift about zero | Cd P, lift E |
| honda-civic-type-r (FK8) | 0.33 | 0.10 | 0.45 | Honda: "negative lift", no figure ([factbook](https://www.honda.co.jp/factbook/auto/CIVIC/201707/20170727_civic-typeR_p07.pdf)) | figures E |
| nissan-gtr (R35) | 0.26 | 0.19 | 0.45 | Nissan: Cd 0.26; +80 kg @ 299 km/h (Car and Driver) | P, split E |
| dodge-viper (ACR, Kumho tyres) | 0.544 | 1.82 | 0.4 | Chrysler: Cd 0.544, +695 kg @ 285 km/h ([spec](https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/attachments/2016_Dodge_Viper_Specs8p8494relih5em1i7jbcj7sinc.pdf)) | P, split E |
| mitsubishi-evo (X) | 0.345 | 0 | 0.5 | Cd: WP list; no lift published | Cd P |
| toyota-ae86 (Trueno liftback) | 0.35 | −0.45 | 0.6 | Cd 0.34–0.38 (sources disagree); 1980s CL about 0.3 | P? / E |
| toyota-supra (GR Supra A90) | 0.29 | −0.05 | 0.55 | Cd: WP list; lift small | Cd P |
| suzuki-carry-truck | 0.50 | −0.15 | 0.55 | Open bed adds drag (JMEST canopy study, no figures) | E |
| suzuki-carry-van | 0.42 | −0.15 | 0.55 | Box van | E |
| ford-mustang-67 (fastback) | 0.47 | −0.6 | 0.6 | 1979 fastback 0.44; 1960s cars lift | E |
| ford-mustang-hoonicorn | 0.60 | 1.0 | 0.4 | Splitter, wing, widebody: ~125 kg @ 160 km/h | E |
| audi-r8 (gen 2) | 0.36 | 0.27 | 0.29 | Audi: +140 kg @ 330 (40 front / 100 rear) ([Audi media](https://www.audi-mediacenter.com/en/the-fastest-production-audi-ever-the-new-audi-r8-4421/aerodynamics-4431)) | P |
| koenigsegg-jesko (Attack) | 0.45 | 2.7 | 0.4 | Koenigsegg: +800 kg @ 250 km/h ([spec](https://www.koenigsegg.com/technical-specifications-jesko-attack)) | DF P, Cd E |
| ferrari-488-gt3 / mercedes-amg-gt3 | 0.42 | 3.0 | 0.4 | No maker publishes; ~1000 kg @ ~210 km/h (evo), L/D ~3 | E |
| toyota-gr86 (2022) | 0.27 | −0.15 | 0.6 | Cd from press, not confirmed by Toyota | P?, lift E |
| toyota-gr86-widebody | 0.38 | 1.3 | 0.38 | ~200 kg @ 180 km/h; Verus 86 kit CFD: balance 38/62 ([PDF](https://cdn.shopify.com/s/files/1/0890/6136/files/0af162_7a79ffe87b404bc4a9727e06ca7afc4d.pdf)) | E |
| porsche-911-996 (Carrera) | 0.30 | −0.15 | 0.33 | Cd: Porsche; Carrera lifts, rear about 2× front | Cd P, lift E |
| honda-nsx-r (NA2) | 0.32 | 0.20 | 0.65 | Honda: lift below zero both ends; Sport Auto (forum) +33 front / +5 rear kg @ 200, i.e. 87 % front, **eased to 65 %** (87 % front downforce on a mid-engine car is doubtful and spins it at speed) | P / P? |
| ford-focus-rs (Mk3) | 0.355 | 0 | 0.5 | Ford: zero lift front and rear (evo, Speedhunters) | P |
| nissan-fairlady-z-s30 (240Z/280Z) | 0.44 | −0.45 | 0.7 | Cd 0.40–0.467 (Brian Long's book via ecomodder); big nose lift (air dam cancelled ~85 lb) | P? / E |
| alfa-romeo-4c | 0.335 | 0.05 | 0.5 | Alfa: Cd 0.335, "negative lift" ([spec PDF](https://www.alfaromeousa.com/content/dam/alfausa/pdf/techsheet/usa/4ccoupe/2015_AR_4C_4CSpider_SP.pdf)) | P |
| honda-s2000 (AP1) | 0.33 | 0 | 0.5 | Honda press kit: Cd 0.33 roof up, flat underbody with near-zero lift both ends (as quoted in period road tests, not checked against the press kit) | P? |
| mclaren-765lt | 0.36 | 0.9 | 0.4 | McLaren: 25 % more downforce than the 720S, active rear wing; absolute figure, Cd and split estimated (~260 kg @ 250 km/h) | P / E |
| w-motors-lykan | 0.31 | 0.05 | 0.45 | No figures given; Cd set toward the claimed 395 km/h (lab 377) | E |
| bugatti-atlantic | 0.35 | 0.1 | 0.45 | Show car, nothing published | E |
| dodge-challenger-hellcat (LB kit) | 0.41 | 0.25 | 0.5 | Kit splitter and boot wing | E |
| mazda-rx7-veilside (C-II) | 0.34 | 0.2 | 0.35 | FD with kit and wing | E |
| mazda-rx7-fortune | 0.36 | 0.15 | 0.4 | Wider body and wing | E |
| porsche-911-rwb (964) | 0.40 | 0.41 | 0.35 | ~80 kg @ 200 from the big rear wing | E |
| mercedes-sls | 0.36 | -0.1 | 0.55 | Mercedes: Cd 0.36; wing up at 120 km/h | Cd P, lift E |
| koenigsegg-one1 | 0.43 | 1.87 | 0.42 | Koenigsegg: 610 kg @ 260 km/h | DF P, Cd E |
| apollo-evo | 0.55 | 3.1 | 0.42 | Apollo: 1350 kg @ 300 km/h | DF P, Cd E |

Ride-height gain (1/m):
- 5: GT3s
- 4: Jesko
- 3: Viper ACR, GR86 widebody
- 2: Daytona, R8, Hoonicorn
- 1: F599, GT-R
- 0: the rest (no aero floor)

## Top speed check (aero-lab vmax vs published, 2026-12-17)

**Within ±6%:**
- GT86 +6%; Daytona −6% (Cd back-solved).
- Elise −3%, Cayman 0%, GT-R +3% (rev-limited), Viper ACR 0%, Evo −4%.
- 67 Mustang −2%, C7 +6%, 996 −3%, Focus RS −1%, 240Z +1%, 4C −2%, F599 −3%, Civic −3%.

**Gaps, explained, not fudged:**
- **GR86 +14% (rev-limited) and GT86 +6%** with the published Cd 0.27. Either that Cd is
  optimistic (real-world coastdowns suggest a CdA nearer 0.6 than our 0.51) or the
  226 km/h figure is conservative.
- **Supra:** held to 250 km/h by its electronic limiter (`LIMITED`; it reaches 248). A tuned engine lifts it; derestricted cars run about 270–285.
- **RX-7 +9%:** the published 250 km/h is for the 255 hp export car. Ours is the 280 hp
  JDM car.
- **Stingray +9%:** the stylised model is smaller (A 1.76 m² against 2.02 published, even
  scaled to length): a model-shape limit.

**To find a Cd:** published first (manufacturer, Sport Auto/AMS tunnel, the WP list).
Failing that, back-solve from a drag-limited published top speed (research.md §3), or
take a similar car. Always record the status.
