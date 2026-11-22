/**
 * Optional demo content for development: four shops in Bulacan with eight published items, so
 * discovery has something to show. Run with `npm run seed:demo` after `npm run seed`.
 *
 * - Idempotent: shops are found by their demo owner's email and skipped when they exist.
 * - The owner accounts cannot be signed into: each gets a random password that is never shown.
 * - No photos are faked (design.md section 9); cards show the branded placeholder.
 * - Remove it all with `npm run seed:demo -- --remove`.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../src/common/password.js';
import { db } from '../src/prisma/db.js';

interface DemoShop {
  key: string;
  name: string;
  providerType: 'individual' | 'business';
  description: string;
  hours: string;
  barangay: string | null;
  city: string;
  latitude: number;
  longitude: number;
  items: { name: string; category: string; description: string; rate: string; unit: 'hour' | 'day' | 'week'; deposit: string | null; conditions: string[] }[];
}

const SHOPS: DemoShop[] = [
  {
    key: 'techrental',
    name: 'TechRental Hub',
    providerType: 'business',
    description: 'Cameras, laptops and event tech for creators and students. Every item is cleaned and tested between rentals.',
    hours: 'Mon–Sat, 9:00 AM – 7:00 PM',
    barangay: 'Santo Niño',
    city: 'Malolos',
    latitude: 14.8466,
    longitude: 120.8132,
    items: [
      { name: 'Canon EOS 250D with 18–55mm lens', category: 'cameras', description: 'Light DSLR that is easy for beginners. Two batteries, charger, 64 GB card and a padded bag.', rate: '500', unit: 'day', deposit: '3000', conditions: ['Valid ID shown at pickup', 'Return with batteries charged'] },
      { name: 'MacBook Air M2, 13-inch', category: 'electronics', description: '8 GB RAM, 256 GB. Fresh macOS install with Office. Charger included.', rate: '600', unit: 'day', deposit: '5000', conditions: ['Valid ID shown at pickup'] },
    ],
  },
  {
    key: 'kampo',
    name: 'Kampo Outdoor Rentals',
    providerType: 'business',
    description: 'Weekend camping kits for groups of two to eight. Ask about bundle rates.',
    hours: 'Daily, 8:00 AM – 6:00 PM',
    barangay: 'Tabe',
    city: 'Guiguinto',
    latitude: 14.8337,
    longitude: 120.8786,
    items: [
      { name: '6-person dome tent', category: 'outdoor', description: 'Waterproof dome tent with rainfly, stakes and ground sheet. Sets up in 15 minutes.', rate: '450', unit: 'day', deposit: '1500', conditions: ['Return dry or tell the owner'] },
      { name: 'Camp stove and cook set', category: 'outdoor', description: 'Single-burner butane stove, pot set for four and utensils. Butane not included.', rate: '250', unit: 'day', deposit: null, conditions: ['Clean before returning'] },
    ],
  },
  {
    key: 'kuyaben',
    name: "Kuya Ben's Tools",
    providerType: 'individual',
    description: 'Tools from my own workshop. Pickup from my garage near the plaza.',
    hours: 'Weekdays after 5:00 PM, weekends all day',
    barangay: 'Poblacion',
    city: 'Plaridel',
    latitude: 14.8872,
    longitude: 120.8573,
    items: [
      { name: 'Cordless drill and bit set', category: 'tools', description: '18 V drill-driver with two batteries and a 40-piece bit set.', rate: '80', unit: 'hour', deposit: '1000', conditions: ['Pickup and return at the garage'] },
      { name: 'Electric pressure washer', category: 'tools', description: 'Good for cars, gates and patios. 5 m hose and two nozzles.', rate: '1500', unit: 'week', deposit: '2000', conditions: ['Use with clean water only'] },
    ],
  },
  {
    key: 'partypod',
    name: 'Party Pod Events',
    providerType: 'business',
    description: 'Speakers, string lights, tables and backdrops for birthdays and small events.',
    hours: 'Tue–Sun, 10:00 AM – 8:00 PM',
    barangay: null,
    city: 'Calumpit',
    latitude: 14.9155,
    longitude: 120.7641,
    items: [
      { name: 'Party speaker with two mics', category: 'events', description: 'Bluetooth speaker with lights, two wireless mics and a stand. Lasts about 8 hours.', rate: '900', unit: 'day', deposit: '2500', conditions: ['Keep indoors or under cover'] },
      { name: 'Warm-white string lights, 20 m', category: 'events', description: 'Plug-in fairy lights for tents, gardens and stages. Two 10 m strands.', rate: '200', unit: 'day', deposit: null, conditions: [] },
    ],
  },
];

const emailFor = (key: string) => `demo-${key}@renta.test`;
const orm = db.orm.public;

async function remove() {
  for (const shop of SHOPS) {
    const user = await orm.User.where({ email: emailFor(shop.key) }).first();
    if (!user) continue;
    for (const profile of await orm.ProviderProfile.where({ ownerId: user.id }).all()) {
      // Conversations real accounts started with demo shops go too.
      for (const conversation of await orm.Conversation.where({ providerId: profile.id }).all()) {
        await orm.Message.where({ conversationId: conversation.id }).deleteAll();
        await orm.ConversationParticipant.where({ conversationId: conversation.id }).deleteAll();
        await orm.Conversation.where({ id: conversation.id }).deleteAll();
      }
      for (const item of await orm.Item.where({ providerId: profile.id }).all()) {
        // Requests real accounts sent to demo items go too, with their history.
        for (const request of await orm.RentalRequest.where({ itemId: item.id }).all()) {
          await orm.RentalRequestEvent.where({ rentalRequestId: request.id }).deleteAll();
          await orm.RentalAgreement.where({ rentalRequestId: request.id }).deleteAll();
          for (const rental of await orm.Rental.where({ rentalRequestId: request.id }).all()) {
            await orm.Review.where({ rentalId: rental.id }).deleteAll();
          }
          await orm.Rental.where({ rentalRequestId: request.id }).deleteAll();
          await orm.RentalRequest.where({ id: request.id }).deleteAll();
        }
        await orm.ItemImage.where({ itemId: item.id }).deleteAll();
        await orm.ItemAvailability.where({ itemId: item.id }).deleteAll();
        await orm.Item.where({ id: item.id }).deleteAll();
      }
      await orm.ProviderLocation.where({ providerId: profile.id }).deleteAll();
      await orm.ProviderProfile.where({ id: profile.id }).deleteAll();
    }
    await orm.Notification.where({ userId: user.id }).deleteAll();
    await orm.RefreshToken.where({ userId: user.id }).deleteAll();
    await orm.UserProfile.where({ userId: user.id }).deleteAll();
    await orm.User.where({ id: user.id }).deleteAll();
    console.log(`Removed ${shop.name}`);
  }
}

async function seed() {
  const categories = new Map((await orm.Category.all()).map((c) => [String(c.slug), c.id]));
  if (categories.size === 0) throw new Error('No categories yet. Run `npm run seed` first.');
  for (const shop of SHOPS) {
    if (await orm.User.where({ email: emailFor(shop.key) }).first()) {
      console.log(`${shop.name} already exists, skipped`);
      continue;
    }
    await db.transaction(async (tx) => {
      const user = await tx.orm.public.User.create({
        email: emailFor(shop.key),
        passwordHash: await hashPassword(randomBytes(32).toString('hex')),
        role: 'owner',
      });
      await tx.orm.public.UserProfile.create({ userId: user.id, fullName: `${shop.name} (demo)` });
      const profile = await tx.orm.public.ProviderProfile.create({
        ownerId: user.id,
        name: shop.name,
        providerType: shop.providerType,
        description: shop.description,
        operatingHours: shop.hours,
        status: 'active',
      });
      await tx.orm.public.ProviderLocation.create({
        providerId: profile.id,
        addressLine: 'Demo address',
        barangay: shop.barangay,
        city: shop.city,
        province: 'Bulacan',
        latitude: shop.latitude.toFixed(6),
        longitude: shop.longitude.toFixed(6),
      });
      for (const item of shop.items) {
        const categoryId = categories.get(item.category);
        if (!categoryId) throw new Error(`Missing category "${item.category}". Run \`npm run seed\` first.`);
        await tx.orm.public.Item.create({
          providerId: profile.id,
          categoryId,
          name: item.name,
          description: item.description,
          rentalRate: item.rate,
          rateUnit: item.unit,
          depositAmount: item.deposit,
          conditions: item.conditions.length ? item.conditions.join('\n') : null,
          status: 'active',
        });
      }
    });
    console.log(`Created ${shop.name} with ${shop.items.length} items`);
  }
}

await (process.argv.includes('--remove') ? remove() : seed());
await db.close();
