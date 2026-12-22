export const LOCALES = ['tr', 'en'];

/** URL of every page per locale. Turkish lives at the root, English under /en. */
const PATHS = {
  home: { tr: '/', en: '/en' },
  list: { tr: '/liste', en: '/en/list' },
  gallery: { tr: '/galeri', en: '/en/gallery' },
  about: { tr: '/hakkinda', en: '/en/about' },
  artwork: { tr: '/eser/:id', en: '/en/artwork/:id' },
};

export const pathFor = (page, locale, id) => PATHS[page][locale].replace(':id', id ?? '');

/** Resolve a pathname to { page, locale, id }, or null when nothing matches. */
export function matchPath(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  for (const [page, byLocale] of Object.entries(PATHS)) {
    for (const locale of LOCALES) {
      const match = path.match(new RegExp(`^${byLocale[locale].replace(':id', '(\\d+)')}$`));
      if (match) return { page, locale, id: match[1] ? Number(match[1]) : null };
    }
  }
  return null;
}

export const CATEGORIES = [
  { id: 'portrait', tr: 'Portre', en: 'Portrait' },
  { id: 'landscape', tr: 'Manzara', en: 'Landscape' },
  { id: 'life', tr: 'Gündelik yaşam', en: 'Everyday life' },
  { id: 'myth', tr: 'Mit ve tarih', en: 'Myth and history' },
  { id: 'faith', tr: 'İnanç', en: 'Faith' },
  { id: 'stilllife', tr: 'Çiçek ve natürmort', en: 'Flowers and still life' },
  { id: 'sculpture', tr: 'Heykel', en: 'Sculpture' },
  { id: 'paper', tr: 'Kâğıt üzerinde', en: 'Works on paper' },
];

export const dict = {
  tr: {
    titleSuffix: 'Başyapıt',
    description:
      'The Metropolitan Museum of Art’ın açık erişim koleksiyonundan seçilmiş 100 başyapıt ve hikâyeleri.',
    nav: { grid: 'Izgara', list: 'Liste', gallery: 'Galeri', about: 'Proje Hakkında', aboutShort: 'Hakkında', menu: 'Menü', close: 'Kapat' },
    filter: {
      filters: 'Filtreler',
      search: 'Ara',
      searchArtwork: 'Eser veya sanatçı ara',
      searchArtist: 'Sanatçı ara…',
      clearInput: 'Temizle',
      clearAndClose: 'Aramayı temizle ve kapat',
      noResults: 'Sonuç bulunamadı',
      searchEmpty: 'Aramanızla eşleşen eser bulunamadı.',
      backToGrid: 'Izgaraya dön',
      clear: 'Filtreleri temizle',
      count: (n) => `${n} eser bulundu`,
      more: 'Keşfet',
    },
    artwork: {
      story: 'Hikâye',
      title: 'Eser',
      artist: 'Sanatçı',
      year: 'Yıl',
      place: 'Bulunduğu yer',
      medium: 'Teknik',
      size: 'Boyut',
      origin: 'Köken',
      source: 'Kaynak',
      sourceLink: 'The Met koleksiyonu',
      location: ({ room, cloisters }) =>
        (cloisters ? 'The Met Cloisters' : 'The Met') + (room ? `, ${room} numaralı salon` : ', New York'),
      inventory: 'Envanter no.',
    },
    intro: {
      skip: 'Geç',
      loading: 'Yükleniyor…',
      layer1: 'New York’taki The Met, beş bin yılı aşkın insanlık yaratımını tek bir çatı altında topluyor.',
      layer2a: 'Bir esere bakmak, bir ana dönmektir;',
      layer2b: 'çünkü hatırlanan her hikâye yaşamaya devam eder.',
    },
    about: {
      heading: 'Proje hakkında',
      artists: 'Sanatçılar',
      meet: 'Keşfet',
      paragraphs: [
        '100 Başyapıt, New York’taki Metropolitan Museum of Art’ın koleksiyonundan seçilmiş yüz eseri ve onların hikâyelerini bir araya getiren dijital bir sanat galerisidir. Amacımız, müzeye hiç gitmemiş birinin bile bu eserlerle baş başa kalabileceği sakin bir alan açmak. Kalabalık yok, kapanış saati yok, önünüzde duran kimse yok; yalnızca siz ve bakmak istediğiniz şey.',
        'Seçki, Antik Mısır’ın küçük mavi su aygırından Van Gogh’un selvilerine, Kanuni Sultan Süleyman’ın tuğrasından Hokusai’nin dalgasına uzanıyor. Her eser bir numara taşıyor; ama asıl önemli olan numaralar değil, arkalarındaki insanlar, şehirler ve tesadüfler. Bir hizmetçinin yarım kalmış uykusu, yorgun bir çocuk gibi uyuyan aşk tanrısı, iflas etmiş bir ressamın aynaya bakışı. Yaklaşık beş bin yıl, yan yana duran yüz kareye sığıyor.',
        'Siteyi üç şekilde gezebilirsiniz. Izgara, eserler arasında kaybolmanız için sonsuz bir yüzeydir: sürükleyin ve nereye varacağınızı görün. Liste, aradığınızı bilenler içindir. Galeri ise her eseri tüm ekrana yayar. Filtreler portreleri, manzaraları, mitleri, inancı, heykelleri ve kâğıt üzerindeki işleri ayırır; ama en iyi keşifler çoğu zaman yanlış kareye tıklayınca olur.',
        'Her eserin sayfasında kısa bir hikâye, künye bilgileri ve yakından bakmanız için ayrıntılar var. Ayrıntıları atlamayın: bir aynanın içindeki iki yabancı, bir kuşun gagasındaki kartvizit ya da kayaların arasına saklanmış bir ressam, ancak yaklaşınca görünür.',
        'Künye bilgileri ve görseller, müzenin açık erişim programından geliyor. Met, kamu malı olan eserlerinin yüksek çözünürlüklü görsellerini herkesin özgürce kullanabilmesi için CC0 lisansıyla paylaşıyor. Hikâyeler ise bu galeri için yeniden yazıldı. Salon numaraları müzenin kayıtlarından alındı; eserler zaman zaman yer değiştirir, gitmeden önce müzenin kendi sayfasına bakmakta yarar var.',
        'Bu bağımsız bir projedir; Metropolitan Museum of Art ile kurumsal bir bağı yoktur. Seçki zamanla değişebilir, büyüyebilir. Yüz eser bir müzenin tamamını anlatmaya yetmez; yalnızca bir başlangıçtır. Bir eserin önünde fazladan birkaç saniye kalırsanız, bu galeri işini yapmış demektir.',
      ],
    },
    footer: {
      rights: 'Görseller: The Met Open Access (CC0)',
      city: 'New York, ABD',
      credit: 'Bağımsız proje',
    },
    notFound: { text: 'Aradığınız sayfa bulunamadı.', back: 'Izgaraya dön' },
  },
  en: {
    titleSuffix: 'Masterpieces',
    description: '100 masterpieces from the open access collection of The Metropolitan Museum of Art, and their stories.',
    nav: { grid: 'Grid', list: 'List', gallery: 'Gallery', about: 'About the Project', aboutShort: 'About', menu: 'Menu', close: 'Close' },
    filter: {
      filters: 'Filters',
      search: 'Search',
      searchArtwork: 'Search artworks or artists',
      searchArtist: 'Search artist…',
      clearInput: 'Clear',
      clearAndClose: 'Clear and close search',
      noResults: 'No results found',
      searchEmpty: 'No artworks match your search.',
      backToGrid: 'Back to the grid',
      clear: 'Clear filters',
      count: (n) => `${n} ${n === 1 ? 'artwork' : 'artworks'} found`,
      more: 'Discover',
    },
    artwork: {
      story: 'Story',
      title: 'Title',
      artist: 'Artist',
      year: 'Date',
      place: 'Location',
      medium: 'Medium',
      size: 'Dimensions',
      origin: 'Origin',
      source: 'Source',
      sourceLink: 'The Met collection',
      location: ({ room, cloisters }) =>
        (cloisters ? 'The Met Cloisters' : 'The Met') + (room ? `, Gallery ${room}` : ', New York'),
      inventory: 'Accession no.',
    },
    intro: {
      skip: 'Skip',
      loading: 'Loading…',
      layer1: 'The Met in New York holds more than five thousand years of human creation under a single roof.',
      layer2a: 'To look at a work of art is to return to a moment;',
      layer2b: 'because every story that is remembered stays alive.',
    },
    about: {
      heading: 'About the project',
      artists: 'Artists',
      meet: 'Discover',
      paragraphs: [
        '100 Masterpieces is a digital art gallery that brings together one hundred works from the collection of The Metropolitan Museum of Art in New York, along with their stories. The aim is to open a quiet space where even someone who has never been to the museum can spend time alone with these works. There are no crowds, no closing time and no one standing in front of you; only you and what you want to look at.',
        'The selection runs from the small blue hippopotamus of ancient Egypt to Van Gogh’s cypresses, and from the tughra of Süleyman the Magnificent to Hokusai’s wave. Every work carries a number, but what matters is not the numbers. It is the people, cities and accidents behind them. A maid’s unfinished sleep, a god of love resting like a tired child, a bankrupt painter’s look into the mirror. Some five thousand years fit into a hundred squares, side by side.',
        'There are three ways to explore. The grid is an endless surface made for getting lost: drag it and see where you end up. The list is for those who know what they are looking for. The gallery lets each work fill the whole screen. Filters sort out portraits, landscapes, myths, faith, sculpture and works on paper, though the best discoveries often come from clicking the wrong square.',
        'Each artwork page has a short story, the catalogue details and close-ups for a nearer look. Do not skip the close-ups: two strangers inside a mirror, a calling card in a bird’s beak or a painter hidden among the rocks only appear when you come near.',
        'The catalogue details and images come from the museum’s open access program. The Met shares high-resolution images of its public domain works under CC0, so that anyone can use them freely. The stories were written for this gallery. Gallery numbers come from the museum’s records. Works do move from time to time, so check the museum’s own page before you go.',
        'This is an independent project with no institutional link to The Metropolitan Museum of Art. The selection may change and grow over time. One hundred works cannot sum up a museum; they are only a beginning. If you stay in front of one of them for a few extra seconds, this gallery has done its job.',
      ],
    },
    footer: {
      rights: 'Images: The Met Open Access (CC0)',
      city: 'New York, USA',
      credit: 'Independent project',
    },
    notFound: { text: 'The page you are looking for does not exist.', back: 'Back to the grid' },
  },
};
