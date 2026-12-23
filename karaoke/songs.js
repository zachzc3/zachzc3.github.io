/* Built-in songs. All are public domain (written before 1929), so the words
   and melodies can be included. Charts are my own transcriptions.
   Token: syllable:Note:beats. "~" = rest. "+" = keep holding the word on a new note.
   A syllable ending in "-" joins the next one into one word. */
window.ENCORE_SONGS = [
  {
    id: 'happy-birthday', title: 'Happy Birthday', artist: 'Traditional (Hill sisters, 1893)',
    blurb: 'Short warm-up. Good for checking your mic.',
    bpm: 96, beatsPerBar: 3, pickup: 1, leadBeats: 3, transpose: -5,
    chords: ['C', 'G7', 'G7', 'C', 'C7', 'F', 'C G7', 'C'],
    lines: [
      'Hap-:G4:0.75 py:G4:0.25 birth-:A4:1 day:G4:1 to:C5:1 you,:B4:2',
      'Hap-:G4:0.75 py:G4:0.25 birth-:A4:1 day:G4:1 to:D5:1 you,:C5:2',
      'Hap-:G4:0.75 py:G4:0.25 birth-:G5:1 day:E5:1 dear:C5:1 friend,:B4:1 +:A4:1',
      'Hap-:F5:0.75 py:F5:0.25 birth-:E5:1 day:C5:1 to:D5:1 you!:C5:3'
    ]
  },
  {
    id: 'jingle-bells', title: 'Jingle Bells', artist: 'James Lord Pierpont, 1857',
    blurb: 'The chorus, twice. Bouncy and easy to hit.',
    bpm: 126, beatsPerBar: 4, pickup: 0, leadBeats: 4, transpose: 0, repeat: 2,
    chords: ['C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G7', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'],
    lines: [
      'Jin-:E4:1 gle:E4:1 bells,:E4:2 jin-:E4:1 gle:E4:1 bells,:E4:2 jin-:E4:1 gle:G4:1 all:C4:1.5 the:D4:0.5 way!:E4:4',
      'Oh,:F4:1 what:F4:1 fun:F4:1.5 it:F4:0.5 is:F4:1 to:E4:1 ride:E4:1 in:E4:0.5 a:E4:0.5 one:E4:1 horse:D4:1 o-:D4:1 pen:E4:1 sleigh,:D4:2 hey!:G4:2',
      'Jin-:E4:1 gle:E4:1 bells,:E4:2 jin-:E4:1 gle:E4:1 bells,:E4:2 jin-:E4:1 gle:G4:1 all:C4:1.5 the:D4:0.5 way!:E4:4',
      'Oh,:F4:1 what:F4:1 fun:F4:1.5 it:F4:0.5 is:F4:1 to:E4:1 ride:E4:1 in:E4:0.5 a:E4:0.5 one:G4:1 horse:G4:1 o-:F4:1 pen:D4:1 sleigh!:C4:4'
    ]
  },
  {
    id: 'saints', title: 'When the Saints Go Marching In', artist: 'Traditional spiritual',
    blurb: 'Big long notes. Hold them steady for points.',
    bpm: 132, beatsPerBar: 4, pickup: 3, leadBeats: 4, transpose: 0, repeat: 2,
    chords: ['C', 'C', 'C', 'C', 'C', 'C', 'G7', 'C', 'C', 'C7', 'F', 'C', 'C G7', 'C'],
    lines: [
      'Oh:C4:1 when:E4:1 the:F4:1 saints:G4:4',
      '~:C4:1 go:C4:1 march-:E4:1 ing:F4:1 in,:G4:4',
      '~:C4:1 Oh:C4:1 when:E4:1 the:F4:1 saints:G4:2 go:E4:2 march-:C4:2 ing:E4:2 in,:D4:4',
      '~:C4:1 Oh:E4:1 how:E4:1 I:D4:1 want:C4:3 to:C4:1 be:E4:2 in:G4:1 that:G4:1 num-:F4:2 ber,:F4:2',
      'When:E4:1 the:F4:1 saints:G4:1 go:E4:1 march-:C4:2 ing:D4:2 in!:C4:4'
    ],
    repeatGapBeats: 1
  },
  {
    id: 'auld-lang-syne', title: 'Auld Lang Syne', artist: 'Robert Burns, 1788',
    blurb: 'For New Year\u2019s Eve. Slow and singable.',
    bpm: 76, beatsPerBar: 4, pickup: 1, leadBeats: 4, transpose: 0, repeat: 2,
    chords: ['F', 'C7', 'F', 'Bb', 'F', 'C7', 'Dm C7', 'F'],
    lines: [
      'Should:C4:1 auld:F4:1.5 ac-:F4:0.5 quain-:F4:1 tance:A4:1 be:G4:1.5 for-:F4:0.5 got:G4:1',
      'and:A4:1 nev-:F4:1.5 er:F4:0.5 brought:A4:1 to:C5:1 mind?:D5:3',
      'Should:D5:1 auld:C5:1.5 ac-:A4:0.5 quain-:A4:1 tance:F4:1 be:G4:1.5 for-:F4:0.5 got:G4:1',
      'and:A4:1 days:F4:1.5 of:D4:0.5 auld:D4:1 lang:C4:1 syne?:F4:3'
    ],
    repeatGapBeats: 0
  }
];
