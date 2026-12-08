import { ROTUNDA } from './gallery'

/**
 * The exhibition catalogue.
 *
 * Every work here was sold at public auction, and every image is a
 * reproduction of that exact painting, downloaded from Wikimedia Commons
 * where it is marked public domain. Auction records and image rights were
 * checked separately; see docs/catalog-verification.md.
 *
 * Three of the requested works (Picasso, Pollock, Warhol) are still in
 * copyright, so no lawful reproduction exists for this site. Each was
 * replaced, in descending price order, by the next most expensive work at
 * public auction whose image can be reused. The replacement is disclosed on
 * that painting's panel via `substitution`.
 */

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

/** Vertical centre of every hung work, in metres. */
export const PAINTING_Y = 1.95

/**
 * Placement is polar: each work hangs on the rotunda wall at `angle`
 * (radians, 0 = due north / the doorway, increasing anticlockwise when seen
 * from above). Salvator Mundi instead hangs in the dedicated end alcove.
 */
export const PAINTING_ANGLES = Object.freeze({
  modigliani2015: 1.05,
  vanGogh: 1.98,
  modigliani2018: 2.91,
  klimt: 3.84,
  monet: 4.77,
})

/**
 * `displayHeight` is the on-wall height of the canvas in metres. Width is
 * derived from `imageAspect`, so every reproduction keeps the proportions of
 * the original painting. Scale is display-only; the `dimensions` field always
 * carries the real measurements of the work.
 */
export const PAINTINGS = deepFreeze([
  {
    id: 'modigliani-nu-couche-2015',
    artist: 'Amedeo Modigliani',
    artistLife: '1884–1920',
    title: 'Nu couché',
    titleEn: 'Reclining Nude',
    year: '1917',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '60 × 92 см',
    angle: PAINTING_ANGLES.modigliani2015,
    displayHeight: 1.55,
    image: '/artworks/modigliani-nu-couche-1917.jpg',
    imageAspect: 1920 / 1209,
    auction: {
      price: 170405000,
      currency: 'USD',
      date: '2015-11-09',
      dateLabel: '2015 оны 11 дүгээр сарын 9',
      house: "Christie's",
      city: 'Нью-Йорк',
      sourceLabel: "Christie's — Nu couché auction record",
      sourceUrl:
        'http://www.christies.com/features/Modigliani-Nu-couche-Reclining-Nude-leads-a-night-of-records-in-New-York-6782-3.aspx',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Modigliani_-_Nu_couch%C3%A9.jpg',
    },
    observation:
      'Биеийн контурыг дагасан бүдүүн хар шугам ба цайвар махны өнгө нь улаан-бор дэвсгэрээс тодрон, зургийг бараг бүхэлд нь эзэлнэ.',
    description:
      'Модильянигийн 1917 онд зурсан алдарт нүцгэн биеийн цувралын нэг. Зураач Леопольд Зборовскийн захиалгаар бүтээж, Парисын Берта Вейллийн галлерейд анх удаа дэлгэсэн боловч цагдаагийн хяналтад хаагдсан түүхтэй. 2015 онд Christie’s-д 170,4 сая доллараар зарагдсан нь тухайн үедээ дэлхийн хоёр дахь хамгийн үнэтэй уран зураг болсон.',
    substitution: {
      for: 'Pablo Picasso — Les femmes d’Alger (Version “O”)',
      reason:
        'Пикассогийн бүтээлүүд зохиогчийн эрхийн хамгаалалтад байгаа тул түүний зургийг энэ сайтад хууль ёсоор ашиглах боломжгүй. Оронд нь нийтийн өмчид шилжсэн, дараагийн хамгийн үнэтэй бүтээлийг сонгосон.',
    },
  },
  {
    id: 'van-gogh-chataigniers',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'Châtaigniers en fleurs',
    titleEn: 'Blossoming Chestnut Trees',
    year: '1890',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '70 × 58 см',
    angle: PAINTING_ANGLES.vanGogh,
    displayHeight: 1.9,
    image: '/artworks/chataigniers-en-fleurs.jpg',
    imageAspect: 1920 / 2326,
    auction: {
      price: 190400000,
      currency: 'USD',
      date: '2026-11-18',
      dateLabel: '2026 оны 11 дүгээр сарын 18',
      house: "Sotheby's",
      city: 'Нью-Йорк',
      priceNote:
        'Хэвлэлд мэдээлсэн нийт үнэ; худалдан авагчийн хураамж орсон.',
      sourceLabel: "Sotheby's — Legendary: The Blaquier-Arrieta Collection",
      sourceUrl:
        'https://www.sothebys.com/en/buy/auction/2026/legendary-the-blaquier-arrieta-collection-evening-auction/vincent-van-gogh-chataigner-en-fleurs-roses-et',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Ch%C3%A2taigniers_en_fleurs.jpg',
    },
    observation:
      'Мөчир, навч, цэцэг бүрийг богино, чичирхийлсэн сойзны хатгуураар бичсэн нь салхитай өдрийн хөдөлгөөнийг мэдрүүлнэ.',
    description:
      'Ван Гог 1890 оны 5 дугаар сарын 24-нд Овер-сюр-Уазед зурсан, нас барахаас хоёрхон сарын өмнөх бүтээл. 60 гаруй жил олон нийтэд үзэгдээгүй, хувийн цуглуулгад хадгалагдсан. 2026 оны 11 дүгээр сард Sotheby’s-д 190,4 сая доллараар зарагдсанаар Ван Гогийн дуудлагын дээд үнэ шинэчлэгдсэн.',
    substitution: null,
  },
  {
    id: 'modigliani-nu-couche-2018',
    artist: 'Amedeo Modigliani',
    artistLife: '1884–1920',
    title: 'Nu couché (sur le côté gauche)',
    titleEn: 'Reclining Nude (on the Left Side)',
    year: '1917',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '89 × 147 см',
    angle: PAINTING_ANGLES.modigliani2018,
    displayHeight: 1.55,
    image: '/artworks/modigliani-nu-couche-2018.jpg',
    imageAspect: 1920 / 1172,
    auction: {
      price: 157159000,
      currency: 'USD',
      date: '2018-05-14',
      dateLabel: '2018 оны 5 дугаар сарын 14',
      house: "Sotheby's",
      city: 'Нью-Йорк',
      sourceLabel: "Sotheby's — Modigliani's greatest nude",
      sourceUrl:
        'https://www.sothebys.com/en/articles/at-157-2-million-modiglianis-greatest-nude-is-also-the-most-expensive-painting-ever-sold-at-sothebys',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Amedeo_Modigliani_014.jpg',
    },
    observation:
      'Хажуу тийшээ хэвтсэн биеийн шугам зотонгийн хэвтээ хүрээг дагаж, гар, хөлийн үзүүр ирмэг хүртэл сунана.',
    description:
      'Модильянигийн нүцгэн биеийн цувралын хамгийн том бүтээлүүдийн нэг. Хажуу тийшээ хэвтсэн биеийн урт шугам, дугуй хэлбэрийн зохирол нь зураачийн хожуу үеийн хэв маягийг тод харуулна. 2018 онд Sotheby’s-д 157,2 сая доллараар зарагдсан.',
    substitution: {
      for: 'Jackson Pollock — Number 7A, 1948',
      reason:
        'Поллокийн бүтээл зохиогчийн эрхийн хамгаалалтад байгаа тул зургийг нь хууль ёсоор ашиглах боломжгүй. Оронд нь нийтийн өмчид шилжсэн, дараагийн хамгийн үнэтэй бүтээлийг сонгосон.',
    },
  },
  {
    id: 'klimt-elisabeth-lederer',
    artist: 'Gustav Klimt',
    artistLife: '1862–1918',
    title: 'Bildnis der Elisabeth Lederer',
    titleEn: 'Portrait of Elisabeth Lederer',
    year: '1914–1916',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '180,4 × 130,5 см',
    angle: PAINTING_ANGLES.klimt,
    displayHeight: 1.9,
    image: '/artworks/elisabeth-lederer.jpg',
    imageAspect: 1920 / 2656,
    auction: {
      price: 236400000,
      currency: 'USD',
      date: '2025-11-18',
      dateLabel: '2025 оны 11 дүгээр сарын 18',
      house: "Sotheby's",
      city: 'Нью-Йорк',
      sourceLabel: "Sotheby's — Breuer opening sales, November 2025",
      sourceUrl:
        'https://www.sothebys.com/en/articles/the-new-york-sales-november-2025-breuer-results',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Gustav_Klimt_Bildnis_der_Elisabeth_Lederer.jpg',
    },
    observation:
      'Загварын цайвар нүүр, гараас ялгарах бараан хүрээ, даашинзны хээ нь алтлаг дэвсгэртэй зэрэгцэн гэрэлтэж, дүрсийг төвд барина.',
    description:
      'Климтын ивээн тэтгэгч Август, Серена Ледерер нарын охин Элизабетын хөрөг. Дайны үед нацистуудад хураагдаж, 1948 онд гэр бүлд нь буцаан өгсөн. 2025 онд Sotheby’s-ийн шинэ Бройер байранд анх удаа дуудлагад гарч, 236,4 сая доллараар зарагдсан.',
    substitution: null,
  },
  {
    id: 'monet-meules',
    artist: 'Claude Monet',
    artistLife: '1840–1926',
    title: 'Meules',
    titleEn: 'Haystacks',
    year: '1890–1891',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '72,7 × 92,6 см',
    angle: PAINTING_ANGLES.monet,
    displayHeight: 1.55,
    image: '/artworks/monet-meules.jpg',
    imageAspect: 1920 / 1521,
    auction: {
      price: 110747000,
      currency: 'USD',
      date: '2019-05-14',
      dateLabel: '2019 оны 5 дугаар сарын 14',
      house: "Sotheby's",
      city: 'Нью-Йорк',
      sourceLabel: "Sotheby's — Monet's Meules",
      sourceUrl:
        'https://www.sothebys.com/en/articles/monets-meules-sells-for-astonishing-110-7-million-a-new-artist-record',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Meules_(W_1273).jpg',
    },
    observation:
      'Бухлын гадаргуу дээрх богино, зэрэгцээ сойзны мөр нь гэрлийн чиглэлийг мэдрүүлж, сүүдрийн хөх, ягаан өнгө нь өдрийн дулааныг тэмдэглэнэ.',
    description:
      'Моне 1890–1891 онд Живернид зурсан өвсний бухал цувралын нэг. Гэрлийн өөрчлөлтийг нэг л дүрсээр олон удаа тэмдэглэсэн цуврал нь орчин үеийн урлагийн гол эхлэл болсон. 2019 онд Sotheby’s-д 110,7 сая доллараар зарагдсан.',
    substitution: {
      for: 'Andy Warhol — Shot Sage Blue Marilyn',
      reason:
        'Уорхолын бүтээл зохиогчийн эрхийн хамгаалалтад байгаа тул зургийг нь хууль ёсоор ашиглах боломжгүй. Оронд нь нийтийн өмчид шилжсэн, дараагийн хамгийн үнэтэй бүтээлийг сонгосон.',
    },
  },
  {
    id: 'leonardo-salvator-mundi',
    artist: 'Leonardo da Vinci',
    artistLife: '1452–1519',
    title: 'Salvator Mundi',
    titleEn: 'Saviour of the World',
    year: 'ойролцоогоор 1500',
    medium: 'Тосон будаг, хуш модон самбар',
    mediumEn: 'Oil on walnut panel',
    dimensions: '65,7 × 45,7 см',
    angle: ROTUNDA.alcove.angle,
    alcove: true,
    displayHeight: 2.0,
    image: '/artworks/salvator-mundi.jpg',
    imageAspect: 1920 / 2825,
    auction: {
      price: 450312500,
      currency: 'USD',
      date: '2017-11-15',
      dateLabel: '2017 оны 11 дүгээр сарын 15',
      house: "Christie's",
      city: 'Нью-Йорк',
      sourceLabel: "Christie's — Leonardo's Salvator Mundi",
      sourceUrl:
        'https://press.christies.com/christies-sells-leonardo-da-vincis-500-year/',
    },
    rights: {
      status: 'public-domain',
      label: 'Нийтийн өмч (Public domain)',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci,_Salvator_Mundi,_c.1500,_oil_on_walnut,_45.4_%C3%97_65.6_cm.jpg',
    },
    observation:
      'Баруун гарын өргөсөн хоёр хуруу адислалыг, зүүн гарт бариулсан болор бөмбөлөг дэлхийг төлөөлнө; нүүрний тайван харц зургийг төвлөрүүлнэ.',
    description:
      'Леонардо да Винчийн Христийг дэлхийн аврагч байдлаар дүрсэлсэн бүтээл. Баруун гарын дээш өргөсөн хуруунууд нь адислалын дохио, зүүн гарт бариулсан болор бөмбөлөг нь дэлхийг төлөөлнө. 2017 онд Christie’s-д 450,3 сая доллараар зарагдсанаар дуудлагын түүхэн дэх хамгийн үнэтэй уран зураг болсон.',
    substitution: null,
  },
])
