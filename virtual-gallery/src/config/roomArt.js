import { ROOM } from './gallery'

/**
 * The five Van Gogh reproductions in the opening room.
 *
 * These are display works rather than catalogue lots: none of them was sold at
 * the auctions that produced the rotunda catalogue, so they carry no price.
 * Every image is a reproduction of the exact painting named, downloaded from
 * Wikimedia Commons, where the file is marked public domain. Rights were
 * checked through the Commons API; see docs/room-art-verification.md.
 *
 * Placement is wall-relative: `wall` names the surface and `along` is the
 * distance from the front wall (for side walls) or from the left wall (for the
 * back wall). The renderer turns that into a position and rotation.
 */

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

/** Vertical centre of the hung room works, in metres. */
export const ROOM_ART_Y = 2.05

export const ROOM_ART = deepFreeze([
  {
    id: 'room-starry-night',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'De sterrennacht',
    titleEn: 'The Starry Night',
    year: '1889',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '73.7 × 92.1 см',
    museum: 'Орчин үеийн урлагийн музей, Нью-Йорк',
    museumEn: 'Museum of Modern Art, New York',
    wall: 'left',
    along: 7.1,
    displayHeight: 1.35,
    imageAspect: 1920 / 1483,
    src: '/artworks/starry-night.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
  },
  {
    id: 'room-sunflowers',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'Наранцэцэг',
    titleEn: 'Sunflowers',
    year: '1888',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '92.1 × 73 см',
    museum: 'Үндэсний галерей, Лондон',
    museumEn: 'The National Gallery, London',
    wall: 'right',
    along: 7.1,
    displayHeight: 1.6,
    imageAspect: 1920 / 2423,
    src: '/artworks/sunflowers-fifteen.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Vincent_Willem_van_Gogh_127.jpg',
  },
  {
    id: 'room-bedroom',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'Унтлагын өрөө',
    titleEn: 'The Bedroom',
    year: '1888',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '72.4 × 91.3 см',
    museum: 'Ван Гогийн музей, Амстердам',
    museumEn: 'Van Gogh Museum, Amsterdam',
    wall: 'left',
    along: 3.6,
    displayHeight: 1.35,
    imageAspect: 1920 / 1523,
    src: '/artworks/the-bedroom.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg',
  },
  {
    id: 'room-irises',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'Шар дэвсгэр дээрх алтанзул цэцэг',
    titleEn: 'Vase with Irises Against a Yellow Background',
    year: '1890',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '92 × 73.5 см',
    museum: 'Ван Гогийн музей, Амстердам',
    museumEn: 'Van Gogh Museum, Amsterdam',
    wall: 'right',
    along: 3.6,
    displayHeight: 1.6,
    imageAspect: 1920 / 2431,
    src: '/artworks/irises.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Irises_-_Google_Art_Project.jpg',
  },
  {
    id: 'room-wheat-field',
    artist: 'Vincent van Gogh',
    artistLife: '1853–1890',
    title: 'Хадуу талбай ба кипарис',
    titleEn: 'Wheat Field with Cypresses',
    year: '1889',
    medium: 'Тосон будаг, зотон даавуу',
    mediumEn: 'Oil on canvas',
    dimensions: '73.2 × 93.4 см',
    museum: 'Метрополитен урлагийн музей, Нью-Йорк',
    museumEn: 'The Metropolitan Museum of Art, New York',
    wall: 'back',
    along: 0,
    displayHeight: 1.35,
    imageAspect: 1920 / 1510,
    src: '/artworks/wheat-field-with-cypresses.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_-_Google_Art_Project.jpg',
  },
])

/** World position and inward-facing yaw for one room work. */
export function roomArtPlacement(art, inset = 0.06) {
  if (art.wall === 'left') {
    return {
      position: [-ROOM.width / 2 + inset, ROOM_ART_Y, art.along],
      rotationY: Math.PI / 2,
    }
  }
  if (art.wall === 'right') {
    return {
      position: [ROOM.width / 2 - inset, ROOM_ART_Y, art.along],
      rotationY: -Math.PI / 2,
    }
  }
  return {
    position: [art.along, ROOM_ART_Y, ROOM.backZ - inset],
    rotationY: Math.PI,
  }
}
