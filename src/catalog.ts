const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const asset = (path: string) => base + path;

export const artist = {
  name: 'Kazusa',
  location: 'Kumamoto, Japan',
  refrain: ['想い。','歌い。','伝える。'],
  genre: 'Hip Hop / Rap',
  quote: ['誰もいない場所から始まり、','誰にも教わらずここまで来た。'],
  bio: [
    ['熊本市生まれのラッパー。音楽は独学。','地元でライブを重ね、イベントも自ら企画する。'],
    ['「KUROKAMI」は作詞も作曲も、プロデュースも自身で手がけた。','2026年、初のアルバム『Tightrope』を発表。','日々の葛藤と、上を目指す思いを8曲に込めた。']
  ],
  links: {
    Instagram: 'https://www.instagram.com/kazusa_official_/',
    YouTube: 'https://www.youtube.com/@kazusa__officiall',
    Spotify: 'https://open.spotify.com/artist/59AxQM4itqIeoVJPSr7NB9',
    'Apple Music': 'https://music.apple.com/jp/artist/6772172168',
  },
  profile: 'https://www.tunecore.co.jp/artists?id=1125266',
};

export const videos = [{
  name: 'Kzs freestyle', release: 'tightrope', length: '02:11',
  url: 'https://www.youtube.com/watch?v=LTi3yPTd1B4',
  still: '/photos/window.webp', director: 'Tyla Shimoide',
}];

type Track = { name: string; spotify: string; apple: string; producer: string; video?: string };
export type Release = {
  id: string; name: string; date: string; type: 'Album' | 'Single';
  art: string; note: string; spotify: string; apple: string; linkcore: string;
  tracks: Track[]; related?: string;
};

export const releases: Release[] = [
  {
    id: 'tightrope', name: 'Tightrope', date: '2026-11-27', type: 'Album',
    note: '「桜山」から「金の林檎」まで、全8曲。$nowDとMelan Sheepを迎えた初のアルバム。',
    art: '/covers/tightrope.webp',
    spotify: '3JeUTUXxC3mnXf2sX9DXKq', apple: 'tightrope/6839550925', linkcore: 'vec9c3E0',
    tracks: [
      { name: '桜山 (feat. $nowD)', producer: 'Svi', spotify: '3SNomqn0hkEXoxGT5SYZHB', apple: '6839550927' },
      { name: 'Kzs freestyle', producer: 'hi ken', spotify: '4qVOPqC7QCkwXygwUs8pQ0', apple: '6839550931', video: videos[0].url },
      { name: 'KZ314便 (skit)', producer: 'Kazusa', spotify: '4RWHxsgKPq18K49ixhtFXv', apple: '6839550935' },
      { name: '片道切符', producer: 'Deapooh', spotify: '4NNCOmkm96FurNXx2EhCPW', apple: '6839551245' },
      { name: 'ルイビを着た悪魔', producer: 'Deapooh', spotify: '5qdKNtSsa1I4tWc0Tbsdc6', apple: '6839551249' },
      { name: 'Poker Virus', producer: 'MakDouble', spotify: '5R1Pdx3715HWAVJ0g15lVF', apple: '6839551251' },
      { name: 'Untitled (feat. Melan Sheep)', producer: 'heff', spotify: '7f76Vd4NG9ABZ7j7i3XPrS', apple: '6839551255' },
      { name: '金の林檎', producer: 'Deapooh', spotify: '7wqnFrzdGOJba0AfmPhI8l', apple: '6839551260' },
    ], related: 'apple'
  },
  {
    id: 'remix', name: 'KUROKAMI (Remix $nowD)', date: '2026-06-15', type: 'Single',
    note: '原曲と同日に発表した$nowDのリミックス。ふたりはのちに「桜山」で共演する。',
    art: '/covers/remix.webp',
    spotify: '4Vw1vxszPnYkdyunDfbrRU', apple: 'kurokami-remix-%24nowd-single/6777068214', linkcore: 'RTxZHEPx',
    tracks: [{ name: 'KUROKAMI (Remix $nowD)', producer: 'Kazusa', spotify: '2gr7na3fyWSc7qFvAc8dlW', apple: '6777068218' }], related: 'kurokami'
  },
  {
    id: 'kurokami', name: 'KUROKAMI', date: '2026-06-15', type: 'Single',
    note: '作詞・作曲・プロデュースはKazusa。$nowDによるリミックスも同日に発表。',
    art: '/covers/kurokami.webp',
    spotify: '5mRP6PfLJbMuAM34kL6pDp', apple: 'kurokami-single/6777066869', linkcore: 'f68E06UX',
    tracks: [{ name: 'KUROKAMI', producer: 'Kazusa', spotify: '7guc8hOy5Fm6tEKnuiMMBx', apple: '6777066997' }], related: 'remix'
  },
  {
    id: 'apple', name: '金の林檎', date: '2026-06-02', type: 'Single',
    note: 'シングル版はKazusaがプロデュース。アルバム版の制作はDeapoohが担当。',
    art: '/covers/apple.webp',
    spotify: '6MLEXI5YhsZm5Fc5jZur0J', apple: 'golden-apple-single/6772447541', linkcore: 'hcZ7mN6V',
    tracks: [{ name: '金の林檎', producer: 'Kazusa', spotify: '3ENscIdHLq97Lt6Mp5xubU', apple: '6772447796' }], related: 'tightrope'
  },
  {
    id: 'gerbela', name: 'Gerbela', date: '2026-05-31', type: 'Single',
    note: '赤い花を表紙にした2分20秒のシングル。作詞・作曲・プロデュースはKazusa。',
    art: '/covers/gerbela.webp',
    spotify: '631TLSbYYNx1TJ4xSdq3no', apple: 'gerbela-single/6772227310', linkcore: 'YzTzRdEA',
    tracks: [{ name: 'Gerbela', producer: 'Kazusa', spotify: '3kTIxavSnjLhCNlPMpZXkG', apple: '6772227334' }], related: 'moon'
  },
  {
    id: 'moon', name: '荒城の月', date: '2026-05-31', type: 'Single',
    note: '「Gerbela」と同じ5月31日に発表。表紙には月を見上げる赤い服の後ろ姿。',
    art: '/covers/moon.webp',
    spotify: '6juRCZ6SgNLm6iab1LePPW', apple: 'the-moon-over-the-ruined-castle-single/6772219547', linkcore: 'MYE0myem',
    tracks: [{ name: '荒城の月', producer: 'Kazusa', spotify: '4Mm3Jw96q9TKAfBECZ2rgQ', apple: '6772219564' }], related: 'gerbela'
  }
];

export const releasePath = (r:Release) => 'music/'+r.id;
export const number = (n: number) => String(n).padStart(2, '0');
export const date = (iso: string) => iso.replaceAll('-', '.');
export function streams(r: Release, track?: Track) {
  return {
    Spotify: 'https://open.spotify.com/' + (track ? 'track/' + track.spotify : 'album/' + r.spotify),
    'Apple Music': 'https://music.apple.com/jp/album/' + r.apple + (track ? '?i=' + track.apple : ''),
  };
}
