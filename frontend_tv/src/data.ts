import { Media, Season } from './types';

export const MOCK_MEDIA: Media[] = [
  {
    id: '1',
    title: 'Tears of Steel',
    description: 'In an apocalyptic future, a group of soldiers and scientists takes refuge in Amsterdam to stop an army of robots that threatens the planet.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg',
    year: '2012',
    rating: 'TV-14',
    type: 'movie'
  },
  {
    id: '2',
    title: 'Big Buck Bunny',
    description: 'A large and lovable rabbit deals with three bullying rodents, flying squirrels, who are determined to squelch his happiness.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
    year: '2008',
    rating: 'PG',
    type: 'movie'
  },
  {
    id: '3',
    title: 'Sintel',
    description: 'A lonely young woman, Sintel, helps and befriends a dragon, whom she calls Scales. But when he is kidnapped by an adult dragon, Sintel decides to embark on a dangerous quest to find him.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg',
    year: '2010',
    rating: 'PG-13',
    type: 'movie'
  },
  {
    id: '4',
    title: 'Elephant Dream',
    description: 'Friends Proog and Emo journey inside the folds of a seemingly infinite Machine, exploring the dark and twisted complex of wires, gears, and cogs, until a moment of conflict pits them against one another.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
    year: '2006',
    rating: 'R',
    type: 'series'
  },
  {
    id: '5',
    title: 'For Bigger Blazes',
    description: 'HBO GO now works with Chromecast -- the easiest way to enjoy online video on your TV.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
    year: '2014',
    rating: 'TV-MA',
    type: 'movie'
  },
  {
    id: '6',
    title: 'For Bigger Escapes',
    description: 'Introducing Chromecast. The easiest way to enjoy online video and music on your TV. For $35.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg',
    year: '2014',
    rating: 'TV-MA',
    type: 'movie'
  },
  {
    id: '7',
    title: 'For Bigger Fun',
    description: 'Introducing Chromecast. The easiest way to enjoy online video and music on your TV. For $35.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerFun.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerFun.jpg',
    year: '2014',
    rating: 'TV-MA',
    type: 'movie'
  },
  {
    id: '8',
    title: 'For Bigger Joyrides',
    description: 'Introducing Chromecast. The easiest way to enjoy online video and music on your TV. For $35.',
    backgroundImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerJoyrides.jpg',
    posterImage: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerJoyrides.jpg',
    year: '2014',
    rating: 'TV-MA',
    type: 'movie'
  }
];

export const MOCK_SEASONS: Season[] = [
  {
    id: 's1',
    title: 'Season 1',
    episodes: [
      {
        id: 'e1',
        title: 'Pilot',
        number: 1,
        thumbnail: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
        synopsis: 'The journey begins inside the machine.',
        progress: 0.8
      },
      {
        id: 'e2',
        title: 'The Wires',
        number: 2,
        thumbnail: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
        synopsis: 'Deep in the complex, they find something unexpected.',
        progress: 0.1
      },
      {
        id: 'e3',
        title: 'Conflict',
        number: 3,
        thumbnail: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
        synopsis: 'A disagreement threatens their friendship.',
        progress: 0
      },
      {
        id: 'e4',
        title: 'Escape',
        number: 4,
        thumbnail: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
        synopsis: 'They must find a way out before it is too late.',
        progress: 0
      }
    ]
  },
  {
    id: 's2',
    title: 'Season 2',
    episodes: [
      {
        id: 'e5',
        title: 'New Horizons',
        number: 1,
        thumbnail: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
        synopsis: 'The machine evolves into something new.',
        progress: 0
      }
    ]
  }
];
