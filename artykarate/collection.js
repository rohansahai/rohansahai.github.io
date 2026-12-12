// Coordinates are fractions of the original, uncropped artwork.
// Frames specify [center X, center Y, magnification] for wide and tall windows.
// Each passage belongs to the painting being left. Reversing retraces that passage.
const works = [
  {
    id: 'conversation', title: 'L’art de la conversation', artist: 'René Magritte', year: '1967',
    note: 'Ink and gouache on paper. Image via Galerie Retelet.',
    source: 'https://galerie-retelet.com/exhibitions/6-rene-magritte-solo-exhibition/',
    alt: 'An eye on a baluster looks toward a suspended curtain above two tiny figures in a cloud-filled landscape.',
    wide: [.51,.499,1.035], tall: [.53,.497,1.027],
    point: [.616,.465], enter: [.616,.465], effect: 'iris', tone: 5
  },
  {
    id: 'house', title: 'Forester’s House in Weissenbach II', artist: 'Gustav Klimt', year: '1914',
    note: 'Garden. Oil on canvas. Courtesy of Neue Galerie New York. Photograph by Hulya Kolabas.',
    source: 'https://www.newyorker.com/magazine/the-art-world/03/25/klimt-landscapes-art-review',
    alt: 'Open shutters and flower boxes peek through the ivy on a house. A green bench sits beside the garden path.',
    wide: [.5,.411,1.02], tall: [.573,.5,1.01],
    point: [.697,.255], enter: [.694,.279], effect: 'window', tone: 7
  },
  {
    id: 'plum', title: 'Plum Garden, Kameido', artist: 'Utagawa Hiroshige', year: '1857',
    note: 'Color woodblock print from One Hundred Famous Views of Edo. Cantor Arts Center, Stanford University. Image via Google Arts & Culture.',
    source: 'https://commons.wikimedia.org/wiki/File:Ando_Hiroshige_-_Plum_Garden,_Kameido_-_Google_Art_Project.jpg',
    alt: 'White blossoms hang from an old plum tree against a pink sky. Visitors pass behind a fence in the distant garden.',
    wide: [.5,.474,1.075], tall: [.495,.504,1.052],
    point: [.4686,.314], widePoint: [.89,.476], enter: [.485,.6], effect: 'blossom', tone: 9
  },
  {
    id: 'bosch', title: 'The Garden of Earthly Delights', artist: 'Hieronymus Bosch', year: '1490–1500',
    note: 'Oil on oak panels. Museo Nacional del Prado, Madrid. Image from the Bosch Research and Conservation Project via Wikimedia Commons.',
    source: 'https://commons.wikimedia.org/wiki/File:The_Garden_of_earthly_delights.jpg',
    alt: 'A triptych unfolds from Eden through a green garden of huge fruits and fantastical creatures to a dark, burning landscape. A couple sits in a transparent sphere by the water.',
    wide: [.50,.50,1.043], tall: [.397,.50,1.045],
    point: [.306,.6848], enter: [.502,.443], effect: 'glass', tone: 2
  },
  {
    id: 'goya', title: 'El pelele', artist: 'Francisco de Goya', year: '1791–1792',
    note: 'The Straw Manikin. Oil on canvas. Tapestry cartoon for the royal residence at El Escorial. Museo Nacional del Prado, Madrid.',
    source: 'https://fundaciongoyaenaragon.es/eng/obra/el-pelele/83',
    alt: 'Four women hold a blanket and toss a straw figure into the air. Its painted face tilts back against a pale blue sky.',
    wide: [.50,.407,1.004], tall: [.475,.493,1.005],
    point: [.2778,.3062], enter: [.285,.299], effect: 'iris', tone: 9
  },
  {
    id: 'portrait', title: 'The Portrait', artist: 'René Magritte', year: '1935',
    note: 'Oil on canvas. The Museum of Modern Art, New York. Gift of Kay Sage Tanguy. © C. Herscovici, Brussels / Artists Rights Society (ARS), New York.',
    source: 'https://www.moma.org/collection/works/79990',
    alt: 'A single eye stares out of a meal on a round white plate. A glass, bottle, fork and knife surround it.',
    wide: [.5,.715,1.01], tall: [.503,.518,1.01],
    point: [.37,.74], enter: [.37,.74], effect: 'sphere', tone: 10
  },
  {
    id: 'avignon', title: 'Les Demoiselles d’Avignon', artist: 'Pablo Picasso', year: '1907',
    note: 'Oil on canvas. The Museum of Modern Art, New York. Acquired through the Lillie P. Bliss Bequest.',
    source: 'https://www.moma.org/collection/works/79766',
    alt: 'Five figures painted in angular planes of pink, orange and blue. The detail shows the mask-like face of the seated figure.',
    wide: [.712,.441,1.91], tall: [.795,.464,2.42],
    point: [.781,.4145], enter: [.781,.4145], effect: 'iris', tone: 3
  },
  {
    id: 'currents', title: 'Watercolor', artist: 'Artist unidentified', year: '',
    note: '“Watercolor” describes the medium. The original title and date are unknown.',
    alt: 'Bands of many colors flow into a series of spirals. Small faces, lips, hands and bodies appear between the bands.',
    wide: [.5,.481,1.047], tall: [.546,.502,1.04],
    point: [.5266,.295], enter: [.5266,.295], effect: 'whirl', tone: 7
  },
  {
    id: 'grove', title: 'Beech Grove I', artist: 'Gustav Klimt', year: 'c. 1902',
    note: 'Oil on canvas. Galerie Neue Meister, Dresden. Image via Google Arts & Culture.',
    source: 'https://commons.wikimedia.org/wiki/File:Gustav_Klimt_-_Beech_Grove_I_-_Google_Art_Project.jpg',
    alt: 'Slender silver trunks rise from a forest floor covered in small flecks of copper and gold.',
    wide: [.5,.46,1.023], tall: [.535,.5,1.02],
    point: [.56,.364], enter: [.56,.364], effect: 'trunks', tone: 2
  },
  {
    id: 'gosaku', title: 'Nakamura Utaemon III as Gosaku', artist: 'Shunkōsai Hokushū', year: '1830',
    note: 'The actor plays Ishikawa Goemon disguised as the farmer Gosaku. Color woodblock print. Princeton University Art Museum, The Anne van Biema Collection Fund, 2011-39.',
    source: 'https://artmuseum.princeton.edu/art/collections/objects/60651',
    alt: 'A kabuki actor clasps his hands in front of a patterned gauze curtain. He wears a pale blue head wrap and deep blue robes.',
    wide: [.5,.353,1.004], tall: [.463,.5,1.005],
    point: [.4314,.271], enter: [.434,.302], effect: 'iris', tone: 5
  },
  {
    id: 'alfa', title: 'Alfa Romeo', artist: 'René Magritte', year: '1924',
    note: 'Harmonie moderne. Advertisement for Alfa Romeo, published in Englebert Magazine, January–February 1925.',
    source: 'https://carstyling.ru/en/entry/Alfa_Romeo_Advertisement_by_Ren_Magritte_1924/images/10910/',
    alt: 'Two women in red and white dresses pose beside a blue car in a geometric cityscape.',
    wide: [.5,.487,1.01], tall: [.591,.49,1.01],
    point: [.81,.481], enter: [.418,.367], effect: 'light', tone: 5
  },
  {
    id: 'lices', title: 'Place des Lices, St. Tropez', artist: 'Paul Signac', year: '1893',
    note: 'Oil on canvas. Carnegie Museum of Art, Pittsburgh, 66.24.2. Photograph by Photolitherland.',
    source: 'https://commons.wikimedia.org/wiki/File:Place_des_Lices_Paul_Signac.jpg',
    alt: 'A man on a bench rests in the shade of blue and violet trees. Patches of golden sunlight dot the ground.',
    wide: [.5,.535,1.02], tall: [.536,.503,1.025],
    point: [.631,.652], enter: [.34,.4], effect: 'dots', tone: 12
  },
  {
    id: 'pool', title: 'Pool Parlor', artist: 'Jacob Lawrence', year: '1942',
    note: 'Watercolor and gouache on paper. The Metropolitan Museum of Art, Arthur Hoppock Hearn Fund, 1942. © The Jacob and Gwendolyn Lawrence Foundation, Seattle / Artists Rights Society (ARS), New York. Photograph by R.M. Lenox.',
    source: 'https://www.metmuseum.org/art/collection/search/488043',
    alt: 'Players lean over deep teal pool tables under green lamps. Cues form diagonals between the colored balls.',
    wide: [.5,.489,1.018], tall: [.58,.506,1.015],
    point: [.769,.548], enter: [.583,.501], effect: 'sphere', tone: 10
  },
  {
    id: 'eye', title: 'Eye in Eye', artist: 'Edvard Munch', year: '1899–1900',
    note: 'Oil on canvas. MUNCH, Oslo, MM.M.00502. © Munchmuseet.',
    source: 'https://www.munch.no/en/object/MM.M.00502',
    alt: 'A red-haired woman and a dark-haired man face each other under a tree. A small red house glows behind them.',
    wide: [.515,.59,1.035], tall: [.512,.555,1.01],
    point: [.6332,.6076], enter: [.6332,.6076], effect: 'iris', tone: 0
  },
  {
    id: 'ralia', title: 'Ralia Ram', artist: '', year: '', mount: true,
    subtitle: 'my great great great great grandfather',
    alt: 'Ralia Ram sits in profile beneath a floral arch between red curtains, wearing a white turban and robe.',
    point: [.4938,.3995], enter: [.4938,.3995], effect: 'iris', tone: 7
  }
];
