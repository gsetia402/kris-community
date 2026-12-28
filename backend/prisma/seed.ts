import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const demoPassword = 'KrisDemo@123';
const ownerPassword = 'password';

const sampleCategories = [
  { name: 'Travel & Adventure', slug: 'travel-adventure', icon: '✈️', sortOrder: 1 },
  { name: 'Sports & Fitness', slug: 'sports-fitness', icon: '⚽', sortOrder: 2 },
  { name: 'Games', slug: 'games', icon: '🎮', sortOrder: 3 },
  { name: 'Photography', slug: 'photography', icon: '📷', sortOrder: 4 },
  { name: 'Music', slug: 'music', icon: '🎵', sortOrder: 5 },
  { name: 'Performing Arts', slug: 'performing-arts', icon: '🎭', sortOrder: 6 },
  { name: 'Party & Nightlife', slug: 'party-nightlife', icon: '🌃', sortOrder: 7 },
  { name: 'Jobs & Careers', slug: 'jobs-careers', icon: '💼', sortOrder: 8 },
  { name: 'Entrepreneurship', slug: 'entrepreneurship', icon: '🚀', sortOrder: 9 },
  { name: 'Build & Create', slug: 'build-create', icon: '🛠️', sortOrder: 10 },
  { name: 'Learning & Training', slug: 'learning-training', icon: '📚', sortOrder: 11 },
  { name: 'Meet New People', slug: 'meet-new-people', icon: '👥', sortOrder: 12 },
  { name: 'Food & Cooking', slug: 'food-cooking', icon: '🍜', sortOrder: 13 },
  { name: 'Religion & Spirituality', slug: 'religion-spirituality', icon: '🧘', sortOrder: 14 },
  { name: 'Volunteering & Causes', slug: 'volunteering-causes', icon: '🌱', sortOrder: 15 },
  { name: 'Movies & Entertainment', slug: 'movies-entertainment', icon: '🎬', sortOrder: 16 },
  { name: 'Support & Community', slug: 'support-community', icon: '❤️', sortOrder: 17 },
];

const sampleTags = [
  { name: 'Motorcycles', icon: '🏍️' },
  { name: 'Cars', icon: '🚗' },
  { name: 'Travel', icon: '✈️' },
  { name: 'Trekking', icon: '🥾' },
  { name: 'Running', icon: '🏃' },
  { name: 'Cricket', icon: '🏏' },
  { name: 'Badminton', icon: '🏸' },
  { name: 'Photography', icon: '📸' },
  { name: 'Music', icon: '🎸' },
  { name: 'Learning', icon: '🧠' },
  { name: 'Volunteering', icon: '❤️' },
  { name: 'Food', icon: '🍜' },
  { name: 'Gaming', icon: '🎮' },
  { name: 'Technology', icon: '💻' },
  { name: 'Networking', icon: '🤝' },
  { name: 'Fitness', icon: '💪' },
  { name: 'Social', icon: '👥' },
];

const subcategoryData: Record<string, string[]> = {
  'travel-adventure': ['Road Trips', 'Trekking', 'Hiking', 'Camping', 'Backpacking', 'Solo Travel', 'Group Travel', 'Bike Trips', 'Car Trips', 'International Travel', 'Weekend Getaways', 'Nature & Outdoors', 'Adventure Sports'],
  'sports-fitness': ['Badminton', 'Football', 'Cricket', 'Tennis', 'Basketball', 'Running', 'Cycling', 'Swimming', 'Gym & Strength Training', 'Yoga', 'Martial Arts', 'Table Tennis', 'Volleyball', 'Fitness'],
  games: ['Board Games', 'Card Games', 'Chess', 'Video Games', 'Mobile Games', 'Console Gaming', 'RPGs', 'Trivia & Quiz', 'Strategy Games', 'Gaming Tournaments'],
  photography: ['Street Photography', 'Portrait Photography', 'Landscape Photography', 'Travel Photography', 'Wildlife Photography', 'Mobile Photography', 'Fashion Photography', 'Food Photography', 'Videography', 'Photo Walks'],
  music: ['Singing', 'Guitar', 'Piano', 'Drums', 'DJing', 'Music Production', 'Songwriting', 'Classical Music', 'Rock', 'Pop', 'Electronic Music', 'Indian Music', 'Jam Sessions', 'Live Music'],
  'performing-arts': ['Acting', 'Drama', 'Theatre', 'Dance', 'Stand-up Comedy', 'Musical Theatre', 'Street Performance', 'Improvisation', 'Theatre Production', 'Stage Performance'],
  'party-nightlife': ['Clubbing', 'Parties', 'Pub Nights', 'DJ Nights', 'Live Music Nights', 'Social Nights', 'Festivals', 'Karaoke', 'Dance Nights', 'House Parties'],
  'jobs-careers': ['Job Opportunities', 'Career Networking', 'Interviews', 'Resume & LinkedIn', 'Freelancing', 'Remote Work', 'Career Switching', 'Mentorship', 'Professional Networking', 'Industry Meetups'],
  entrepreneurship: ['Startups', 'Business Ideas', 'Founders', 'Networking', 'Funding & Investment', 'Pitching', 'Small Business', 'E-commerce', 'Side Hustles', 'Startup Events'],
  'build-create': ['DIY', 'Makers', 'Electronics', 'Robotics', '3D Printing', 'Woodworking', 'Crafts', 'Coding Projects', 'App Development', 'Hardware Projects', 'Home Projects', 'Innovation'],
  'learning-training': ['Programming', 'Design', 'Marketing', 'Business', 'Languages', 'Public Speaking', 'Leadership', 'Personal Development', 'Workshops', 'Certifications', 'Skill Development', 'Coaching'],
  'meet-new-people': ['Social Meetups', 'Networking', 'New in Town', 'Friendship', 'Singles & Social', 'Expat Meetups', 'Community Meetups', 'Interest Groups', 'Weekend Socials'],
  'food-cooking': ['Cooking', 'Baking', 'Street Food', 'Food Tours', 'Restaurants', 'Cafés', 'Food Photography', 'Home Cooking', 'Indian Cuisine', 'International Cuisine', 'Food Tasting', 'Potlucks'],
  'religion-spirituality': ['Meditation', 'Mindfulness', 'Spiritual Discussions', 'Religious Gatherings', 'Philosophy', 'Bhakti & Devotion', 'Satsang', 'Spiritual Retreats', 'Scripture & Study'],
  'volunteering-causes': ['Community Service', 'Environment', 'Animal Welfare', 'Education', 'Blood Donation', 'Food Donation', 'Social Work', 'Fundraising', 'Disaster Relief', 'Clean-up Drives'],
  'movies-entertainment': ['Movies', 'Web Series', 'Film Making', 'Film Discussions', 'Film Festivals', 'Anime', 'TV Shows', 'Pop Culture', 'Movie Nights', 'Film Clubs'],
  'support-community': ['Peer Support', 'Parenting & Families', 'New Parents', 'Caregiving', 'Grief & Loss', 'Disability & Accessibility', 'Senior Support', 'Women Support', 'Men Support', 'Life Challenges', 'Community Help', 'Mutual Aid'],
};

const seedTags = [
  ...sampleTags,
  ...sampleCategories.map((category) => ({ name: category.name, icon: category.icon })),
  ...Object.values(subcategoryData).flatMap((names) => names.map((name) => ({ name, icon: '•' }))),
];

const communityData = [
  {
    name: 'Pune Himalayan Riders',
    description: 'Weekend rides and long motorcycle trips around Maharashtra.',
    purposes: ['HOBBY', 'SOCIAL'],
    city: 'Pune',
    tags: ['Motorcycles', 'Travel'],
    coverImageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1558981285-6f0c94958bb6?w=200&q=80',
  },
  {
    name: 'Pune Travel Lovers',
    description: 'Explore India and beyond through road trips, treks and meetups.',
    purposes: ['SOCIAL', 'HOBBY'],
    city: 'Pune',
    tags: ['Travel', 'Trekking'],
    coverImageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=200&q=80',
  },
  {
    name: 'Pune Runners',
    description: 'Morning and evening running groups for all levels.',
    purposes: ['HOBBY', 'COMPETITION'],
    city: 'Pune',
    tags: ['Running', 'Fitness'],
    coverImageUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=200&q=80',
  },
  {
    name: 'Pune Photography Club',
    description: 'Photo walks, workshops and exhibitions for every skill level.',
    purposes: ['LEARNING', 'HOBBY'],
    city: 'Pune',
    tags: ['Photography', 'Travel'],
    coverImageUrl: 'https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?w=200&q=80',
  },
  {
    name: 'Pune Food Explorers',
    description: 'Discover hidden gems, street food and new cuisines in Pune.',
    purposes: ['SOCIAL', 'HOBBY'],
    city: 'Pune',
    tags: ['Food', 'Social'],
    coverImageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?w=200&q=80',
  },
  {
    name: 'Pune Tech Network',
    description: 'Meetups, talks and networking for technology professionals.',
    purposes: ['NETWORKING', 'LEARNING'],
    city: 'Pune',
    tags: ['Technology', 'Networking'],
    coverImageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&q=80',
  },
  {
    name: 'Blood Donation Volunteers Pune',
    description: 'Connecting blood donors with people and hospitals in need.',
    purposes: ['SOCIAL_IMPACT'],
    city: 'Pune',
    tags: ['Volunteering', 'Social'],
    coverImageUrl: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=200&q=80',
  },
  {
    name: 'Pune Badminton Social',
    description: 'Friendly badminton games and doubles tournaments every week.',
    purposes: ['HOBBY', 'COMPETITION', 'SOCIAL'],
    city: 'Pune',
    tags: ['Badminton', 'Fitness', 'Social'],
    coverImageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80',
    logoUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=200&q=80',
  },
];

const eventData = [
  {
    title: 'Lonavala Sunrise Ride',
    community: 'Pune Himalayan Riders',
    description: 'An early morning ride through the ghats with breakfast at the top.',
    type: 'FREE' as const,
    location: 'Katraj Chowk, Pune',
    startTime: '2026-09-19T05:30:00+05:30',
    endTime: '2026-09-19T12:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1504215680853-026ed2a45def?w=1000&q=80',
    tags: ['Motorcycles', 'Travel'],
  },
  {
    title: 'Sunday Badminton Doubles',
    community: 'Pune Badminton Social',
    description: 'Drop in for friendly doubles matches. All skill levels welcome.',
    type: 'FREE' as const,
    location: 'Deccan Gymkhana Courts, Pune',
    startTime: '2026-09-20T08:00:00+05:30',
    endTime: '2026-09-20T11:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1000&q=80',
    tags: ['Badminton', 'Fitness'],
  },
  {
    title: 'Sunday Meetup - Travel Stories',
    community: 'Pune Travel Lovers',
    description: 'Share your travel stories and meet fellow travelers over coffee.',
    type: 'FREE' as const,
    location: 'Koregaon Park, Pune',
    startTime: '2026-09-20T10:00:00+05:30',
    endTime: '2026-09-20T12:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&q=80',
    tags: ['Travel', 'Social'],
  },
  {
    title: 'Monsoon Photography Walk',
    community: 'Pune Photography Club',
    description: 'A relaxed photo walk around the old city with practical tips.',
    type: 'FREE' as const,
    location: 'Shaniwar Wada, Pune',
    startTime: '2026-09-26T16:00:00+05:30',
    endTime: '2026-09-26T19:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1000&q=80',
    tags: ['Photography', 'Travel'],
  },
  {
    title: 'Goa Road Trip',
    community: 'Pune Travel Lovers',
    description: 'Three-day road trip from Pune to Goa with a small group.',
    type: 'PAID' as const,
    price: 8999,
    currency: 'INR',
    location: 'Goa',
    startTime: '2026-10-10T06:00:00+05:30',
    endTime: '2026-10-12T20:00:00+05:30',
    maxAttendees: 20,
    coverImageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1000&q=80',
    tags: ['Travel', 'Social'],
  },
  {
    title: 'Pune Street Food Crawl',
    community: 'Pune Food Explorers',
    description: 'An evening crawl through Pune’s favourite local food spots.',
    type: 'PAID' as const,
    price: 799,
    currency: 'INR',
    location: 'FC Road, Pune',
    startTime: '2026-10-03T18:30:00+05:30',
    endTime: '2026-10-03T21:30:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1000&q=80',
    tags: ['Food', 'Social'],
  },
  {
    title: 'Build Night: AI for Everyone',
    community: 'Pune Tech Network',
    description: 'Short talks, demos and networking for curious builders.',
    type: 'FREE' as const,
    location: 'Baner Startup Hub, Pune',
    startTime: '2026-10-08T18:00:00+05:30',
    endTime: '2026-10-08T21:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1000&q=80',
    tags: ['Technology', 'Networking', 'Learning'],
  },
  {
    title: 'Pune 5K Community Run',
    community: 'Pune Runners',
    description: 'A friendly 5K run followed by coffee and stretching.',
    type: 'FREE' as const,
    location: 'Pashan Lake, Pune',
    startTime: '2026-10-11T06:30:00+05:30',
    endTime: '2026-10-11T09:00:00+05:30',
    coverImageUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=1000&q=80',
    tags: ['Running', 'Fitness'],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(demoPassword, 10);
  const ownerPasswordHash = await bcrypt.hash(ownerPassword, 10);

  const categories = await Promise.all(
    sampleCategories.map((category) => prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, icon: category.icon, sortOrder: category.sortOrder, isActive: true },
      create: category,
    }))
  );
  await prisma.category.updateMany({
    where: { slug: { notIn: sampleCategories.map((category) => category.slug) } },
    data: { isActive: false },
  });
  const categoryBySlug = (slug: string) => categories.find((category) => category.slug === slug)!;

  const tags = await Promise.all(
    seedTags.map((tag) =>
      prisma.tag.upsert({
        where: { slug: tag.name.toLowerCase() },
        update: { name: tag.name, icon: tag.icon },
        create: { name: tag.name, slug: tag.name.toLowerCase(), icon: tag.icon },
      })
    )
  );
  const tagByName = (name: string) => tags.find((tag) => tag.name === name)!;
  const tagCategoryMap: Record<string, string> = {
    ...Object.fromEntries(sampleCategories.map((category) => [category.name, category.slug])),
    ...Object.fromEntries(Object.entries(subcategoryData).flatMap(([categorySlug, names]) => names.map((name) => [name, categorySlug]))),
    Motorcycles: 'travel-adventure',
    Cars: 'travel-adventure',
    Travel: 'travel-adventure',
    Trekking: 'travel-adventure',
    Running: 'sports-fitness',
    Cricket: 'sports-fitness',
    Badminton: 'sports-fitness',
    Fitness: 'sports-fitness',
    Photography: 'photography',
    Music: 'music',
    Learning: 'learning-training',
    Volunteering: 'volunteering-causes',
    Food: 'food-cooking',
    Gaming: 'games',
    Technology: 'build-create',
    Networking: 'meet-new-people',
    Social: 'meet-new-people',
  };
  await Promise.all(Object.entries(tagCategoryMap).map(([tagName, categorySlug]) =>
    prisma.tag.update({ where: { id: tagByName(tagName).id }, data: { categoryId: categoryBySlug(categorySlug).id } })
  ));

  const owner = await prisma.user.upsert({
    where: { email: 'owner@kris.app' },
    update: { passwordHash: ownerPasswordHash, name: 'Priya Sharma', city: 'Pune', gender: 'Female', phone: '+919876540001' },
    create: {
      email: 'owner@kris.app',
      passwordHash: ownerPasswordHash,
      name: 'Priya Sharma',
      handle: 'priyasharma',
      bio: 'Building welcoming communities around Pune.',
      city: 'Pune',
      gender: 'Female',
      phone: '+919876540001',
    },
  });

  const demoUsers = await Promise.all([
    { email: 'maya@kris.app', name: 'Maya Patel', handle: 'mayapatel', city: 'Pune', gender: 'Female', phone: '+919876540002', bio: 'Photographer, traveller and coffee enthusiast.' },
    { email: 'arjun@kris.app', name: 'Arjun Mehta', handle: 'arjunmehta', city: 'Pune', gender: 'Male', phone: '+919876540003', bio: 'Weekend rider and badminton fan.' },
    { email: 'rohan@kris.app', name: 'Rohan Kulkarni', handle: 'rohankulkarni', city: 'Pune', gender: 'Male', phone: '+919876540004', bio: 'Product builder and community learner.' },
    { email: 'sana@kris.app', name: 'Sana Khan', handle: 'sanakhan', city: 'Pune', gender: 'Female', phone: '+919876540005', bio: 'Foodie and volunteer.' },
  ].map((user) => prisma.user.upsert({
    where: { email: user.email },
    update: { ...user, passwordHash },
    create: { ...user, passwordHash },
  })));

  const interestPlan: Array<[any, string[]]> = [
    [owner, ['Travel & Adventure', 'Sports & Fitness']],
    [demoUsers[0], ['Photography', 'Travel & Adventure']],
    [demoUsers[1], ['Sports & Fitness', 'Travel & Adventure']],
    [demoUsers[2], ['Build & Create', 'Learning & Training']],
    [demoUsers[3], ['Food & Cooking', 'Volunteering & Causes']],
  ];
  for (const [user, interests] of interestPlan) {
    for (const interest of interests) {
      await prisma.userInterest.upsert({
        where: { userId_tagId: { userId: user.id, tagId: tagByName(interest).id } },
        update: {},
        create: { userId: user.id, tagId: tagByName(interest).id },
      });
    }
  }

  const allUsers = [owner, ...demoUsers];
  const communities = new Map<string, any>();

  for (const item of communityData) {
    const community = await prisma.community.upsert({
      where: { id: (await prisma.community.findFirst({ where: { name: item.name }, select: { id: true } }))?.id || '00000000-0000-0000-0000-000000000000' },
      update: {
        description: item.description,
        purposes: item.purposes as any,
        city: item.city,
        coverImageUrl: item.coverImageUrl,
        logoUrl: item.logoUrl,
      },
      create: {
        name: item.name,
        description: item.description,
        purposes: item.purposes as any,
        city: item.city,
        coverImageUrl: item.coverImageUrl,
        logoUrl: item.logoUrl,
        isPublic: true,
        ownerId: owner.id,
        tags: { create: item.tags.map((name) => ({ tagId: tagByName(name).id })) },
      },
      include: { tags: true },
    });

    for (const tagName of item.tags) {
      await prisma.communityTag.upsert({
        where: { communityId_tagId: { communityId: community.id, tagId: tagByName(tagName).id } },
        update: {},
        create: { communityId: community.id, tagId: tagByName(tagName).id },
      });
    }
    await prisma.membership.upsert({
      where: { userId_communityId: { userId: owner.id, communityId: community.id } },
      update: { role: 'OWNER', status: 'JOINED' },
      create: { userId: owner.id, communityId: community.id, role: 'OWNER', status: 'JOINED' },
    });
    communities.set(item.name, community);
  }

  const membershipPlan = [
    ['Pune Himalayan Riders', [demoUsers[1], demoUsers[2]]],
    ['Pune Travel Lovers', [demoUsers[0], demoUsers[1], demoUsers[3]]],
    ['Pune Runners', [demoUsers[1], demoUsers[3]]],
    ['Pune Photography Club', [demoUsers[0], demoUsers[2]]],
    ['Pune Food Explorers', [demoUsers[0], demoUsers[3]]],
    ['Pune Tech Network', [demoUsers[2], demoUsers[1]]],
    ['Blood Donation Volunteers Pune', [demoUsers[0], demoUsers[3]]],
    ['Pune Badminton Social', [demoUsers[1], demoUsers[2], demoUsers[3]]],
  ] as const;

  for (const [name, users] of membershipPlan) {
    const community = communities.get(name);
    for (const user of users) {
      await prisma.membership.upsert({
        where: { userId_communityId: { userId: user.id, communityId: community.id } },
        update: { status: 'JOINED', role: 'MEMBER' },
        create: { userId: user.id, communityId: community.id, status: 'JOINED', role: 'MEMBER' },
      });
    }
  }

  const events = new Map<string, any>();
  for (const item of eventData) {
    const community = communities.get(item.community);
    const existing = await prisma.event.findFirst({ where: { title: item.title, communityId: community.id } });
    const event = existing
      ? await prisma.event.update({
          where: { id: existing.id },
          data: {
            description: item.description,
            type: item.type,
            price: item.price,
            currency: item.currency,
            location: item.location,
            startTime: new Date(item.startTime),
            endTime: new Date(item.endTime),
            maxAttendees: item.maxAttendees,
            coverImageUrl: item.coverImageUrl,
            status: 'PUBLISHED',
          },
        })
      : await prisma.event.create({
          data: {
            communityId: community.id,
            title: item.title,
            description: item.description,
            type: item.type,
            price: item.price,
            currency: item.currency,
            location: item.location,
            startTime: new Date(item.startTime),
            endTime: new Date(item.endTime),
            maxAttendees: item.maxAttendees,
            coverImageUrl: item.coverImageUrl,
            status: 'PUBLISHED',
            createdById: owner.id,
            tags: { create: item.tags.map((name) => ({ tagId: tagByName(name).id })) },
          },
        });
    events.set(item.title, event);

    for (const tagName of item.tags) {
      await prisma.eventTag.upsert({
        where: { eventId_tagId: { eventId: event.id, tagId: tagByName(tagName).id } },
        update: {},
        create: { eventId: event.id, tagId: tagByName(tagName).id },
      });
    }
  }

  const registrations = [
    ['Lonavala Sunrise Ride', [demoUsers[1], demoUsers[2]]],
    ['Sunday Badminton Doubles', [demoUsers[0], demoUsers[1], demoUsers[3]]],
    ['Sunday Meetup - Travel Stories', [demoUsers[0], demoUsers[3]]],
    ['Monsoon Photography Walk', [demoUsers[0], demoUsers[2]]],
    ['Pune Street Food Crawl', [demoUsers[0], demoUsers[3]]],
    ['Build Night: AI for Everyone', [demoUsers[2], demoUsers[1]]],
  ] as const;

  for (const [title, users] of registrations) {
    const event = events.get(title);
    for (const user of users) {
      await prisma.eventRegistration.upsert({
        where: { userId_eventId: { userId: user.id, eventId: event.id } },
        update: { status: 'REGISTERED' },
        create: { userId: user.id, eventId: event.id, status: 'REGISTERED' },
      });
    }
  }

  // Seed a sample Badminton Tournament in Pune Badminton Social
  const badmintonCommunity = communities.get('Pune Badminton Social');
  if (badmintonCommunity) {
    const tournamentTitle = 'Pune Badminton Open (Doubles)';
    const existingTourneyEvent = await prisma.event.findFirst({
      where: { title: tournamentTitle, communityId: badmintonCommunity.id },
    });
    const tourneyEvent = existingTourneyEvent
      ? await prisma.event.update({
          where: { id: existingTourneyEvent.id },
          data: {
            description: 'Knockout doubles badminton tournament for all skill levels. Best of 3 sets to 21 points. Feather shuttles provided.',
            type: 'PAID',
            price: 499,
            currency: 'INR',
            location: 'Deccan Gymkhana Courts, Pune',
            startTime: new Date('2026-12-20T08:00:00+05:30'),
            endTime: new Date('2026-12-20T18:00:00+05:30'),
            maxAttendees: 16,
            coverImageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1000&q=80',
            status: 'PUBLISHED',
          },
        })
      : await prisma.event.create({
          data: {
            communityId: badmintonCommunity.id,
            title: tournamentTitle,
            description: 'Knockout doubles badminton tournament for all skill levels. Best of 3 sets to 21 points. Feather shuttles provided.',
            type: 'PAID',
            price: 499,
            currency: 'INR',
            location: 'Deccan Gymkhana Courts, Pune',
            startTime: new Date('2026-12-20T08:00:00+05:30'),
            endTime: new Date('2026-12-20T18:00:00+05:30'),
            maxAttendees: 16,
            coverImageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1000&q=80',
            status: 'PUBLISHED',
            createdById: owner.id,
          },
        });

    for (const tagName of ['Sports & Fitness', 'Badminton']) {
      await prisma.eventTag.upsert({
        where: { eventId_tagId: { eventId: tourneyEvent.id, tagId: tagByName(tagName).id } },
        update: {},
        create: { eventId: tourneyEvent.id, tagId: tagByName(tagName).id },
      });
    }

    const tournament = await prisma.tournament.upsert({
      where: { eventId: tourneyEvent.id },
      update: {
        sport: 'Badminton',
        format: 'KNOCKOUT',
        entryType: 'DOUBLES',
        teamSize: 2,
        maxEntries: 16,
        prizePool: '₹15,000 + Trophies',
        rules: 'BWF rally point scoring (best of 3 sets to 21). Report 15 minutes before your match.',
      },
      create: {
        eventId: tourneyEvent.id,
        sport: 'Badminton',
        format: 'KNOCKOUT',
        entryType: 'DOUBLES',
        teamSize: 2,
        maxEntries: 16,
        prizePool: '₹15,000 + Trophies',
        rules: 'BWF rally point scoring (best of 3 sets to 21). Report 15 minutes before your match.',
      },
    });

    const sampleEntries = [
      { user: owner, name: 'Smash Queens', partnerName: 'Neha Joshi' },
      { user: demoUsers[1], name: 'Deccan Shuttlers', partnerName: 'Kabir Rao' },
      { user: demoUsers[2], name: 'Net Ninjas', partnerName: 'Siddharth Nair' },
      { user: demoUsers[3], name: 'Drop Shot Duo', partnerName: 'Ananya Deshmukh' },
    ];
    for (const item of sampleEntries) {
      const existingEntry = await prisma.tournamentEntry.findFirst({
        where: { tournamentId: tournament.id, captainId: item.user.id, isGuestEntry: false },
      });
      if (existingEntry) {
        await prisma.tournamentEntry.update({
          where: { id: existingEntry.id },
          data: { name: item.name, partnerName: item.partnerName, category: 'DOUBLES' },
        });
      } else {
        await prisma.tournamentEntry.create({
          data: {
            tournamentId: tournament.id,
            captainId: item.user.id,
            name: item.name,
            category: 'DOUBLES',
            partnerName: item.partnerName,
          },
        });
      }
      await prisma.eventRegistration.upsert({
        where: { userId_eventId: { userId: item.user.id, eventId: tourneyEvent.id } },
        update: { status: 'REGISTERED' },
        create: { userId: item.user.id, eventId: tourneyEvent.id, status: 'REGISTERED' },
      });
    }
  }

  console.log('Demo seed complete.');
  console.log('Owner login: owner@kris.app / password');
  console.log('Demo logins: maya@kris.app, arjun@kris.app, rohan@kris.app, sana@kris.app / KrisDemo@123');
  console.log(`Created/updated ${allUsers.length} users, ${communities.size} communities, and ${events.size} events.`);
}

main()
  .catch((error) => {
    console.error(error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
