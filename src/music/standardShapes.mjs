// Grips guitarists learn first. The Chord Dictionary ranks them ahead of other shapes,
// because a score for stretch and fingers cannot know which grip is customary.
// Strings run low E to high e; x is muted.

// Open-position shapes, listed per chord.
export const OPEN_SHAPES = Object.freeze({
  C: ["x32010"], D: ["xx0232"], E: ["022100"], G: ["320003", "320033"], A: ["x02220"],
  Am: ["x02210"], Dm: ["xx0231"], Em: ["022000"],
  C7: ["x32310"], D7: ["xx0212"], E7: ["020100"], G7: ["320001"], A7: ["x02020"], B7: ["x21202"],
  Cmaj7: ["x32000"], Dmaj7: ["xx0222"], Emaj7: ["021100"], Fmaj7: ["xx3210"], Gmaj7: ["320002"], Amaj7: ["x02120"],
  Am7: ["x02010"], Dm7: ["xx0211"], Em7: ["022030", "020000"],
  C6: ["x32210"], Am6: ["x02212"], Cadd9: ["x32030", "x32033"], Aadd9: ["x02420"], Eadd9: ["024100"],
  Dsus2: ["xx0230"], Dsus4: ["xx0233"], Asus2: ["x02200"], Asus4: ["x02230"], Esus4: ["022200"],
  A7sus4: ["x02030"], E7sus4: ["020200"], "Am(maj7)": ["x02110"], Bm7b5: ["x20201"], "Fmaj7#11": ["xx3200"],
  "D/F#": ["200232"], "G/B": ["x20033"], "C/G": ["332010"], "C/E": ["032010"], "Am/G": ["302210"]
});

// Movable shapes, written at the lowest fret they can sit on. The lowest
// sounding string holds the root.
export const MOVABLE_SHAPES = Object.freeze({
  "": ["133211", "x13331"],
  m: ["133111", "x13321"],
  7: ["131211", "x13131", "1x121x"],
  m7: ["131111", "x13121", "1x111x"],
  maj7: ["1x221x", "x13231"],
  "m(maj7)": ["x13221"],
  9: ["x21222"],
  m9: ["x31333"],
  maj9: ["x2132x"],
  13: ["1x123x"],
  6: ["2x132x"],
  m6: ["2x122x"],
  "6/9": ["x2112x"],
  dim: ["x1232x"],
  m7b5: ["x1212x", "2x221x"],
  dim7: ["2x121x", "x2313x"],
  aug: ["x3211x"],
  "7#9": ["x2123x"],
  "7b9": ["x2121x"],
  "maj7#11": ["x1223x"],
  sus2: ["x13311"],
  sus4: ["133311", "x13341"],
  "7sus4": ["131311", "x13141"],
  5: ["133xxx", "x133xx", "13xxxx", "x13xxx"]
});
