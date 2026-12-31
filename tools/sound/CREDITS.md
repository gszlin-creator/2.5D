# Whose recordings these are

The tunes are our own, written out in `tunes.py`. The instruments and the effects are built from other people's free recordings.
Everything below is CC0 (no conditions) unless it says otherwise. We thank them all the same.

| What | Whose | Where |
| --- | --- | --- |
| Strings, wind, brass, harp, timpani, percussion | Versilian Studios, VSCO 2 Community Edition | github.com/sgossner/VSCO-2-CE |
| Tenor saxophone, vibraphone, piano, tubular bells, gong, anvil, shaker | Versilian Community Sample Library | github.com/sgossner/VCSL |
| Drum kits and double bass (Swirly Drums, Big Rusty Drums, Meatbass) | Karoryfer Samples | github.com/sfzinstruments |
| Spanish classical guitar | FreePats project | freepats.zenvoid.org |
| Electric piano (jRhodes3d) | Jeffrey Learman. The samples are CC BY 4.0; his licence puts no conditions on music made with them | github.com/sfzinstruments/jlearman.jRhodes3d |
| RPG Audio, Impact Sounds, Casino Audio | Kenney | kenney.nl |
| Water, breaking, creature, wood and metal, RPG and general effects packs | rubberduck | opengameart.org |
| Books, toolbox, bottles, saw, knives, paper cutter, melon, whooshes, shop sounds | Ben Burnes | abstractionmusic.com |

Air, fire and the lowest thumps are partly made from noise and sine waves in `effects.py`.

## Making them again

Put the libraries in one folder and name it in `SOUND_LIB` (the folder names are in `players.py`, `band.py` and `effects.py`), then:

    pip install numpy scipy soundfile soxr pyloudnorm pedalboard
    python3 render.py road job boss
    python3 effects.py

Both write to `public/sound` and to the lists in `src/sound`.
